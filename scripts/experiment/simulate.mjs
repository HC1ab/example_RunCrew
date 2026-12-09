#!/usr/bin/env node
// A/B 실험 kpi_layout 시뮬레이션: 가상 사용자로 운영 중인 DORA API를 호출해 실험 로그를 남긴다.
// - 사용자마다 /api/flags를 두 번 불러 같은 variant가 오는지(할당 일관성) 확인
// - exposure 이벤트를 보내고, 가상 클릭 확률(A 30%, B 40%)에 따라 kpi_click 이벤트를 보낸다
// - 서버(/api/events)가 기록한 variant와 클라이언트가 받은 variant가 같은지 확인
// 클릭 행동은 실제 사용자가 아니라 시드 고정 난수로 만든 가상 데이터다.
//
// 사용: API_BASE=https://... node scripts/experiment/simulate.mjs [사용자 수] > experiments/kpi-layout/log.json

const API_BASE = process.env.API_BASE;
const USERS = Number(process.argv[2] ?? 200);
const CLICK_RATE = { A: 0.3, B: 0.4 };
const SEED = 20261210;

if (!API_BASE) {
  console.error("API_BASE 환경 변수가 필요합니다");
  process.exit(1);
}

// mulberry32: 같은 시드면 같은 클릭 결과가 나오도록
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function call(path, init) {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json();
}

const send = (user, event, variant) =>
  call("/api/events", { method: "POST", body: JSON.stringify({ user, experiment: "kpi_layout", event, variant }) });

const random = rng(SEED);
const rows = [];
for (let i = 0; i < USERS; i++) {
  const user = `sim-${String(i).padStart(4, "0")}`;
  const first = await call(`/api/flags?user=${user}`);
  const second = await call(`/api/flags?user=${user}`);
  const variant = first.experiments.kpi_layout;
  const exposure = await send(user, "exposure", variant);
  const clicked = random() < CLICK_RATE[variant];
  const click = clicked ? await send(user, "kpi_click", variant) : null;
  rows.push({
    user,
    variant,
    consistent: variant === second.experiments.kpi_layout,
    serverVariant: exposure.variant,
    clicked,
    clickAccepted: click?.accepted ?? null,
    levelGuide: first.flags.dashboard_level_guide,
  });
}

const by = (v) => rows.filter((r) => r.variant === v);
const summary = Object.fromEntries(
  ["A", "B"].map((v) => {
    const g = by(v);
    const clicks = g.filter((r) => r.clicked).length;
    return [v, { users: g.length, exposures: g.length, clicks, ctr: g.length ? Math.round((clicks / g.length) * 1000) / 1000 : null }];
  }),
);

console.log(
  JSON.stringify(
    {
      experiment: "kpi_layout",
      apiBase: "(운영 DORA API)",
      ranAt: new Date().toISOString(),
      seed: SEED,
      simulatedClickRate: CLICK_RATE,
      checks: {
        assignmentConsistent: rows.every((r) => r.consistent),
        serverMatchesClient: rows.every((r) => r.serverVariant === r.variant),
        allClicksAccepted: rows.filter((r) => r.clicked).every((r) => r.clickAccepted === true),
        levelGuideRollout: `${rows.filter((r) => r.levelGuide).length}/${rows.length}`,
      },
      summary,
      events: rows,
    },
    null,
    2,
  ),
);
