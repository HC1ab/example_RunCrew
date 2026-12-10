import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FLAGS, assignVariant, bucket, buildEvent, countEvent, evaluate, experimentStats, isEnabled } from "../worker/src/flags.mjs";
import { handle } from "../worker/src/index.mjs";

const users = Array.from({ length: 10000 }, (_, i) => `user-${i}`);

describe("Feature Flag", () => {
  it("3개 이상 정의돼 있다", () => {
    assert.ok(Object.keys(FLAGS).length >= 3);
  });

  it("환경 변수가 대상 사용자·기본값보다 우선한다", () => {
    assert.equal(isEnabled("dashboard_level_guide", "beta-tester"), true);
    assert.equal(isEnabled("dashboard_level_guide", "beta-tester", { FLAG_DASHBOARD_LEVEL_GUIDE: "off" }), false);
    assert.equal(isEnabled("history_api", null), false);
    assert.equal(isEnabled("history_api", null, { FLAG_HISTORY_API: "on" }), true);
  });

  it("비율 롤아웃은 사용자마다 고정이고 설정 비율(20%) 근처로 켜진다", () => {
    const on = users.filter((u) => isEnabled("dashboard_level_guide", u)).length;
    assert.ok(Math.abs(on / users.length - 0.2) < 0.02, `on=${on}`);
    assert.equal(isEnabled("dashboard_level_guide", "user-42"), isEnabled("dashboard_level_guide", "user-42"));
  });

  it("없는 플래그는 꺼짐", () => {
    assert.equal(isEnabled("nope", "u"), false);
  });
});

describe("A/B 실험", () => {
  it("같은 사용자는 항상 같은 variant를 받는다", () => {
    for (const u of users.slice(0, 200)) assert.equal(assignVariant("kpi_layout", u), assignVariant("kpi_layout", u));
  });

  it("두 variant가 50:50 근처로 나뉜다", () => {
    const b = users.filter((u) => assignVariant("kpi_layout", u) === "B").length;
    assert.ok(Math.abs(b / users.length - 0.5) < 0.02, `B=${b}`);
  });

  it("실험 버킷은 플래그 롤아웃과 독립적이다", () => {
    assert.notEqual(bucket("kpi_layout", "user-1"), bucket("dashboard_level_guide", "user-1"));
  });

  it("이벤트는 서버가 다시 계산한 variant로 기록하고 불일치를 표시한다", () => {
    const real = assignVariant("kpi_layout", "user-7");
    const fake = real === "A" ? "B" : "A";
    const { record } = buildEvent({ user: "user-7", experiment: "kpi_layout", event: "kpi_click", variant: fake }, 0);
    assert.equal(record.variant, real);
    assert.equal(record.clientVariantMismatch, true);
  });

  it("알 수 없는 실험·이벤트·잘못된 사용자 ID는 거부한다", () => {
    assert.equal(buildEvent({ user: "u", experiment: "x", event: "exposure" }).error, "unknown experiment");
    assert.equal(buildEvent({ user: "u", experiment: "kpi_layout", event: "buy" }).error, "unknown event");
    assert.equal(buildEvent({ user: "<script>", experiment: "kpi_layout", event: "exposure" }).error, "invalid user");
  });

  it("사용자 없이 평가하면 실험 할당이 없다", () => {
    assert.deepEqual(evaluate(null).experiments, {});
  });
});

describe("worker 플래그 엔드포인트", () => {
  const call = (path, { method = "GET", body, env = {} } = {}) =>
    handle(new Request(`https://api.example${path}`, { method, body }), {
      env,
      fetchImpl: async () => new Response(JSON.stringify([{ date: "2026-12-01" }])),
    });

  it("/api/flags는 사용자별 플래그와 variant를 돌려준다", async () => {
    const res = await call("/api/flags?user=beta-tester");
    const data = await res.json();
    assert.equal(data.flags.dashboard_level_guide, true);
    assert.equal(data.experiments.kpi_layout, assignVariant("kpi_layout", "beta-tester"));
    assert.equal((await call("/api/flags?user=a%20b")).status, 400);
  });

  it("/api/history는 history_api 플래그로 켜고 끈다", async () => {
    assert.equal((await call("/api/history")).status, 404);
    assert.equal((await call("/api/history", { env: { FLAG_HISTORY_API: "on" } })).status, 200);
  });

  it("/api/events는 올바른 이벤트를 202로 받고 잘못된 것은 400", async () => {
    const ok = await call("/api/events", { method: "POST", body: JSON.stringify({ user: "u1", experiment: "kpi_layout", event: "exposure" }) });
    assert.equal(ok.status, 202);
    assert.equal((await call("/api/events", { method: "POST", body: "{" })).status, 400);
    assert.equal((await call("/api/events")).status, 405);
  });

  it("CORS 사전 요청(OPTIONS)에 204와 허용 헤더로 답한다", async () => {
    const res = await call("/api/events", { method: "OPTIONS" });
    assert.equal(res.status, 204);
    assert.match(res.headers.get("access-control-allow-methods"), /POST/);
  });

  it("/api/history 원본을 못 읽으면 503", async () => {
    const res = await handle(new Request("https://api.example/api/history"), {
      env: { FLAG_HISTORY_API: "on" },
      fetchImpl: async () => new Response("", { status: 500 }),
    });
    assert.equal(res.status, 503);
  });

  it("chaos_health_failure가 켜지면 /health가 500", async () => {
    assert.equal((await call("/health", { env: { FLAG_CHAOS_HEALTH_FAILURE: "on" } })).status, 500);
  });
});

// Workers KV를 흉내 낸 메모리 저장소 (list는 2개씩 끊어서 커서 처리까지 확인)
function fakeKv() {
  const store = new Map();
  return {
    store,
    getWithMetadata: async (key) => ({ value: store.get(key)?.value ?? null, metadata: store.get(key)?.metadata ?? null }),
    put: async (key, value, { metadata } = {}) => void store.set(key, { value, metadata }),
    list: async ({ prefix, cursor }) => {
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).sort();
      const start = Number(cursor ?? 0);
      const page = keys.slice(start, start + 2).map((name) => ({ name, metadata: store.get(name).metadata }));
      const done = start + 2 >= keys.length;
      return { keys: page, list_complete: done, cursor: done ? undefined : String(start + 2) };
    },
  };
}

describe("실험 지표 집계 (KV)", () => {
  const rec = (user, variant, event, at = "2026-12-10T01:00:00Z") => ({ user, variant, event, experiment: "kpi_layout", at });

  it("날짜·variant·이벤트별로 세고, 시뮬레이션 사용자는 제외한다", async () => {
    const kv = fakeKv();
    await countEvent(kv, rec("u1", "A", "exposure"));
    await countEvent(kv, rec("u2", "A", "exposure"));
    await countEvent(kv, rec("u3", "B", "kpi_click", "2026-12-11T01:00:00Z"));
    await countEvent(kv, rec("sim-0001", "B", "exposure"));
    assert.equal(kv.store.get("kpi_layout:2026-12-10:A:exposure").metadata.count, 2);
    assert.equal(kv.store.has("kpi_layout:2026-12-10:B:exposure"), false);

    const stats = await experimentStats(kv, "kpi_layout");
    assert.deepEqual(stats.totals, { A: { exposure: 2, kpi_click: 0 }, B: { exposure: 0, kpi_click: 1 } });
    assert.deepEqual(stats.days.map((d) => d.date), ["2026-12-10", "2026-12-11"]);
  });

  it("KV가 없으면 집계는 건너뛰고 통계는 0", async () => {
    await countEvent(undefined, rec("u1", "A", "exposure"));
    const stats = await experimentStats(undefined, "kpi_layout");
    assert.deepEqual(stats.totals.A, { exposure: 0, kpi_click: 0 });
    assert.equal(await experimentStats(undefined, "nope"), null);
  });

  it("/api/events가 KV에 세고, /api/experiments/kpi_layout/stats로 읽는다", async () => {
    const kv = fakeKv();
    const env = { EXPERIMENT_KV: kv };
    const post = (body) => handle(new Request("https://api.example/api/events", { method: "POST", body: JSON.stringify(body) }), { env });
    assert.equal((await post({ user: "u9", experiment: "kpi_layout", event: "exposure" })).status, 202);
    const res = await handle(new Request("https://api.example/api/experiments/kpi_layout/stats"), { env });
    const stats = await res.json();
    assert.equal(stats.storage, "kv");
    const v = assignVariant("kpi_layout", "u9");
    assert.equal(stats.totals[v].exposure, 1);
    assert.equal((await handle(new Request("https://api.example/api/experiments/nope/stats"), { env })).status, 404);
  });

  it("KV 오류가 나도 이벤트는 202로 받는다", async () => {
    const env = { EXPERIMENT_KV: { getWithMetadata: async () => { throw new Error("kv down"); } } };
    const res = await handle(new Request("https://api.example/api/events", { method: "POST", body: JSON.stringify({ user: "u1", experiment: "kpi_layout", event: "exposure" }) }), { env });
    assert.equal(res.status, 202);
  });
});
