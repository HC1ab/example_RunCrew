import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_AGE_HOURS, METRICS_URL, handle } from "../worker/src/index.mjs";

const NOW = Date.parse("2026-12-08T12:00:00Z");
const hoursAgo = (h) => new Date(NOW - h * 3_600_000).toISOString();

const upstream = (body, status = 200) => async (url) => {
  assert.equal(url, METRICS_URL);
  return new Response(JSON.stringify(body), { status });
};

const get = (path, opts = {}) =>
  handle(new Request(`https://api.example${path}`, { method: opts.method ?? "GET" }), { now: NOW, ...opts });

describe("worker", () => {
  it("/health는 배포 버전과 함께 200을 돌려준다", async () => {
    const res = await get("/health", { env: { VERSION: "abc123", CF_VERSION_METADATA: { id: "v-1" } } });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: "ok", version: "abc123", versionId: "v-1", time: "2026-12-08T12:00:00.000Z" });
  });

  it("/ready는 최근 지표면 200", async () => {
    const res = await get("/ready", { fetchImpl: upstream({ generatedAt: hoursAgo(3) }) });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).ageHours, 3);
  });

  it("/ready는 지표가 오래되면 503", async () => {
    const res = await get("/ready", { fetchImpl: upstream({ generatedAt: hoursAgo(MAX_AGE_HOURS + 1) }) });
    assert.equal(res.status, 503);
    assert.equal((await res.json()).status, "stale");
  });

  it("원본을 못 읽으면 503", async () => {
    const res = await get("/api/metrics", { fetchImpl: upstream({}, 500) });
    assert.equal(res.status, 503);
    assert.match((await res.json()).error, /upstream 500/);
  });

  it("/api/metrics는 원본 JSON을 CORS·캐시 헤더와 함께 전달한다", async () => {
    const body = { generatedAt: hoursAgo(1), metrics: { x: 1 } };
    const res = await get("/api/metrics", { fetchImpl: upstream(body) });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    assert.match(res.headers.get("cache-control"), /max-age=300/);
    assert.deepEqual(await res.json(), body);
  });

  it("없는 경로는 404, GET 외 메서드는 405", async () => {
    assert.equal((await get("/nope")).status, 404);
    assert.equal((await get("/health", { method: "POST" })).status, 405);
  });
});
