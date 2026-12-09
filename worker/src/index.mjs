// RunCrew DORA API — Cloudflare Workers에서 도는 서버리스 API
// GET /health       살아 있는지(liveness). 배포된 커밋(VERSION)을 돌려준다
// GET /ready        지표 데이터를 읽을 수 있고 MAX_AGE_HOURS 안에 갱신됐는지(readiness). 아니면 503
// GET /api/metrics  dora-metrics 브랜치의 dora.json을 CORS와 캐시를 붙여 그대로 전달

export const METRICS_URL = "https://raw.githubusercontent.com/HC1ab/example_RunCrew/dora-metrics/dora.json";
// DORA Metrics 워크플로우가 매일 돌므로 이틀이 지나면 갱신이 멈춘 것으로 본다
export const MAX_AGE_HOURS = 48;
const CACHE_SECONDS = 300;

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      ...headers,
    },
  });

async function loadMetrics(fetchImpl) {
  const res = await fetchImpl(METRICS_URL, { cf: { cacheTtl: CACHE_SECONDS } });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  return res.json();
}

export async function handle(request, { env = {}, fetchImpl = fetch, now = Date.now() } = {}) {
  const { pathname } = new URL(request.url);
  const version = env.VERSION ?? "dev";

  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ error: "method not allowed" }, 405, { allow: "GET, HEAD" });
  }

  if (pathname === "/health") {
    return json({ status: "ok", version, time: new Date(now).toISOString() });
  }

  if (pathname === "/ready" || pathname === "/api/metrics") {
    let metrics;
    try {
      metrics = await loadMetrics(fetchImpl);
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

  return json({ error: "not found", routes: ["/health", "/ready", "/api/metrics"] }, 404);
}

export default {
  fetch: (request, env) => handle(request, { env }),
};
