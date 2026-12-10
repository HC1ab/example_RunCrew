// RunCrew DORA API — Cloudflare Workers에서 도는 서버리스 API
// GET /health       살아 있는지(liveness). 배포된 커밋(VERSION)과 버전 ID를 돌려준다
// GET /ready        지표 데이터를 읽을 수 있고 MAX_AGE_HOURS 안에 갱신됐는지(readiness). 아니면 503
// GET /api/metrics  dora-metrics 브랜치의 dora.json을 CORS와 캐시를 붙여 그대로 전달
// GET /api/history  일별 지표 기록 (history_api 플래그가 켜졌을 때만)
// GET /api/flags?user=<id>   사용자별 Feature Flag와 실험 variant
// POST /api/events  실험 이벤트(exposure, kpi_click) 기록 → Workers Logs + KV 일별 집계
// GET /api/experiments/<이름>/stats  실험 variant별·일별 이벤트 수

import { buildEvent, countEvent, evaluate, experimentStats, isEnabled } from "./flags.mjs";

const DATA_BRANCH = "https://raw.githubusercontent.com/HC1ab/example_RunCrew/dora-metrics";
export const METRICS_URL = `${DATA_BRANCH}/dora.json`;
export const HISTORY_URL = `${DATA_BRANCH}/dora-history.json`;
// DORA Metrics 워크플로우가 매일 돌므로 이틀이 지나면 갱신이 멈춘 것으로 본다
export const MAX_AGE_HOURS = 48;
const CACHE_SECONDS = 300;
const USER_ID = /^[\w-]{1,64}$/;

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      ...headers,
    },
  });

async function loadJson(fetchImpl, url = METRICS_URL) {
  const res = await fetchImpl(url, { cf: { cacheTtl: CACHE_SECONDS } });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  return res.json();
}

export async function handle(request, { env = {}, fetchImpl = fetch, now = Date.now() } = {}) {
  const { pathname, searchParams } = new URL(request.url);
  const version = env.VERSION ?? "dev";
  // 요청을 처리한 배포 버전 ID. Canary 검사에서 어느 버전이 응답했는지 확인하는 데 쓴다
  const versionId = env.CF_VERSION_METADATA?.id ?? null;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, POST",
        "access-control-allow-headers": "content-type",
      },
    });
  }

  if (pathname === "/api/events") {
    if (request.method !== "POST") return json({ error: "method not allowed" }, 405, { allow: "POST" });
    let body;
    try {
      body = JSON.parse(await request.text());
    } catch {
      return json({ error: "invalid json" }, 400);
    }
    const { record, error } = buildEvent(body, now);
    if (error) return json({ error }, 400);
    console.log(JSON.stringify(record));
    try {
      await countEvent(env.EXPERIMENT_KV, record);
    } catch (err) {
      // 집계 실패가 이벤트 수신을 막지 않게 한다 (원본은 Workers Logs에 남아 있음)
      console.error(`[dora-api] experiment count failed: ${err.message}`);
    }
    return json({ accepted: true, variant: record.variant }, 202);
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ error: "method not allowed" }, 405, { allow: "GET, HEAD" });
  }

  if (pathname === "/health") {
    if (isEnabled("chaos_health_failure", null, env)) {
      console.error("[dora-api] chaos_health_failure flag is on");
      return json({ status: "error", version, versionId, reason: "chaos_health_failure" }, 500);
    }
    return json({ status: "ok", version, versionId, time: new Date(now).toISOString() });
  }

  const statsMatch = pathname.match(/^\/api\/experiments\/([\w-]+)\/stats$/);
  if (statsMatch) {
    const stats = await experimentStats(env.EXPERIMENT_KV, statsMatch[1]);
    if (!stats) return json({ error: "unknown experiment" }, 404);
    return json({ ...stats, storage: env.EXPERIMENT_KV ? "kv" : "none" }, 200, { "cache-control": "no-store" });
  }

  if (pathname === "/api/flags") {
    const user = searchParams.get("user");
    if (user != null && !USER_ID.test(user)) return json({ error: "invalid user" }, 400);
    return json(evaluate(user, env), 200, { "cache-control": "no-store" });
  }

  if (pathname === "/api/history") {
    if (!isEnabled("history_api", null, env)) return json({ error: "not found" }, 404);
    try {
      return json(await loadJson(fetchImpl, HISTORY_URL), 200, { "cache-control": `public, max-age=${CACHE_SECONDS}` });
    } catch (err) {
      return json({ status: "unavailable", error: err.message }, 503);
    }
  }

  if (pathname === "/ready" || pathname === "/api/metrics") {
    let metrics;
    try {
      metrics = await loadJson(fetchImpl);
    } catch (err) {
      console.error(`[dora-api] metrics fetch failed: ${err.message}`);
      return json({ status: "unavailable", version, error: err.message }, 503);
    }

    if (pathname === "/api/metrics") {
      return json(metrics, 200, { "cache-control": `public, max-age=${CACHE_SECONDS}` });
    }

    const ageHours = (now - Date.parse(metrics.generatedAt)) / 3_600_000;
    const fresh = ageHours <= MAX_AGE_HOURS;
    if (!fresh) console.warn(`[dora-api] metrics are stale: ${ageHours.toFixed(1)}h`);
    return json(
      { status: fresh ? "ok" : "stale", version, generatedAt: metrics.generatedAt, ageHours: Math.round(ageHours * 10) / 10 },
      fresh ? 200 : 503,
    );
  }

  return json(
    { error: "not found", routes: ["/health", "/ready", "/api/metrics", "/api/history", "/api/flags", "/api/events", "/api/experiments/<name>/stats"] },
    404,
  );
}

export default {
  fetch: (request, env) => handle(request, { env }),
};
