// Feature Flag와 A/B 실험 평가
// 평가 순서: 환경 변수(FLAG_<이름>=on|off, 전체 강제) → 대상 사용자(users) → 비율 롤아웃(rollout %) → 기본값
// 사용자별 결정은 해시 버킷으로 하므로 같은 사용자는 언제나 같은 결과를 받는다 (저장소 불필요).

export const FLAGS = {
  history_api: {
    description: "GET /api/history 엔드포인트 (일별 지표 기록)",
    default: false,
  },
  dashboard_level_guide: {
    description: "대시보드 DORA 레벨 기준표 (베타)",
    default: false,
    users: ["beta-tester", "hc1ab"],
    rollout: 20,
  },
  maintenance_banner: {
    description: "대시보드 상단 점검 안내 배너 (운영 토글)",
    default: false,
  },
  chaos_health_failure: {
    description: "/health가 500을 반환 (Canary 자동 롤백 검증용, 운영에서는 항상 off)",
    default: false,
  },
};

export const EXPERIMENTS = {
  kpi_layout: {
    description: "B v2: 레벨 배지를 크게 + 다음 등급까지 남은 거리를 보여주면 카드 클릭(상세 보기)이 늘어나는가",
    variants: ["A", "B"],
    events: ["exposure", "kpi_click"],
  },
};

// FNV-1a 32bit → 0..9999 버킷. 실험·플래그마다 salt를 달리해 서로 독립적으로 나눈다
export function bucket(salt, user) {
  let h = 0x811c9dc5;
  for (const ch of `${salt}:${user}`) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % 10000;
}

const envKey = (name) => `FLAG_${name.toUpperCase()}`;

export function isEnabled(name, user, env = {}) {
  const flag = FLAGS[name];
  if (!flag) return false;
  const forced = env[envKey(name)];
  if (forced === "on") return true;
  if (forced === "off") return false;
  if (user && flag.users?.includes(user)) return true;
  if (user && flag.rollout && bucket(name, user) < flag.rollout * 100) return true;
  return flag.default;
}

export function assignVariant(experiment, user) {
  const { variants } = EXPERIMENTS[experiment];
  return variants[bucket(experiment, user) % variants.length];
}

export function evaluate(user, env = {}) {
  return {
    user,
    flags: Object.fromEntries(Object.keys(FLAGS).map((name) => [name, isEnabled(name, user, env)])),
    experiments: user ? Object.fromEntries(Object.keys(EXPERIMENTS).map((e) => [e, assignVariant(e, user)])) : {},
  };
}

// 이벤트 검증: 알 수 없는 실험·이벤트는 거부하고, variant는 서버가 다시 계산한 값을 기록한다
export function buildEvent(body, now = Date.now()) {
  const { user, experiment, event, variant } = body ?? {};
  if (typeof user !== "string" || !/^[\w-]{1,64}$/.test(user)) return { error: "invalid user" };
  const exp = EXPERIMENTS[experiment];
  if (!exp) return { error: "unknown experiment" };
  if (!exp.events.includes(event)) return { error: "unknown event" };
  const assigned = assignVariant(experiment, user);
  return {
    record: {
      type: "experiment_event",
      experiment,
      event,
      user,
      variant: assigned,
      // 클라이언트가 다른 variant를 보냈다면 할당 일관성 문제를 로그에서 찾을 수 있게 남긴다
      clientVariantMismatch: variant != null && variant !== assigned,
      at: new Date(now).toISOString(),
    },
  };
}

// ── 실험 지표 집계 (Workers KV) ───────────────────────────────────────
// 키: <실험>:<날짜>:<variant>:<이벤트>, 개수는 메타데이터에 둬서 list 한 번으로 모두 읽는다.
// shortcut: get → put 사이에 동시 요청이 오면 1건이 빠질 수 있음 (KV는 원자적 증가가 없음),
//           트래픽이 초당 수 건을 넘으면 Durable Object나 Analytics Engine으로 바꾼다
export async function countEvent(kv, record) {
  // 시뮬레이션 사용자(sim-*)는 실제 운영 지표에 섞지 않는다
  if (!kv || record.user.startsWith("sim-")) return;
  const key = `${record.experiment}:${record.at.slice(0, 10)}:${record.variant}:${record.event}`;
  const { metadata } = await kv.getWithMetadata(key);
  const count = (metadata?.count ?? 0) + 1;
  await kv.put(key, String(count), { metadata: { count } });
}

export async function experimentStats(kv, experiment) {
  const exp = EXPERIMENTS[experiment];
  if (!exp) return null;
  const empty = () => Object.fromEntries(exp.events.map((e) => [e, 0]));
  const byDate = {};
  const totals = Object.fromEntries(exp.variants.map((v) => [v, empty()]));
  let cursor;
  do {
    const page = kv ? await kv.list({ prefix: `${experiment}:`, cursor }) : { keys: [], list_complete: true };
    for (const { name, metadata } of page.keys) {
      const [, date, variant, event] = name.split(":");
      if (!totals[variant] || !(event in totals[variant])) continue;
      byDate[date] ??= Object.fromEntries(exp.variants.map((v) => [v, empty()]));
      byDate[date][variant][event] += metadata?.count ?? 0;
      totals[variant][event] += metadata?.count ?? 0;
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  const days = Object.keys(byDate).sort().map((date) => ({ date, ...byDate[date] }));
  return { experiment, description: exp.description, variants: exp.variants, events: exp.events, totals, days };
}
