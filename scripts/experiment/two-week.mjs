#!/usr/bin/env node
// 2주(14일) A/B 운영 시뮬레이션
// - 페르소나 피드백(experiments/kpi-layout/feedback/*.json)의 visitsPerWeek, clickLikelihood를 행동 패턴으로 쓴다
// - 페르소나마다 비슷한 사용자 N명(세그먼트)을 만들고, variant는 운영 DORA API(/api/flags)가 할당한다
// - 매일 방문 확률 = visitsPerWeek / 7, 방문하면 exposure, 클릭 확률 = clickLikelihood[variant]
// 실제 사람의 행동이 아니라 LLM 페르소나가 스스로 답한 패턴을 확대한 가상 데이터다.
//
// 사용: API_BASE=https://... node scripts/experiment/two-week.mjs [세그먼트당 사용자 수] > experiments/kpi-layout/two-week.json
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { analyzeExperiment } from "./stats.mjs";

export const START = "2026-12-10";
const DAY_MS = 86_400_000;

// mulberry32: 시드가 같으면 같은 결과
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// users: [{ user, segment, variant, visitProb, clickProb: { A, B } }]
export function simulate(users, { days = 14, start = START, seed = 20261210 } = {}) {
  const random = rng(seed);
  const events = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(Date.parse(start) + d * DAY_MS).toISOString().slice(0, 10);
    for (const u of users) {
      if (random() >= u.visitProb) continue;
      events.push({ day: d + 1, date, user: u.user, segment: u.segment, variant: u.variant, event: "exposure" });
      if (random() < u.clickProb[u.variant]) {
        events.push({ day: d + 1, date, user: u.user, segment: u.segment, variant: u.variant, event: "kpi_click" });
      }
    }
  }
  return events;
}

// 방문 단위 클릭률(클릭 수 / 노출 수)을 variant별로 센다
export function visitCtr(events) {
  const out = {};
  for (const e of events) {
    out[e.variant] ??= { exposures: 0, clicks: 0 };
    out[e.variant][e.event === "exposure" ? "exposures" : "clicks"]++;
  }
  for (const v of Object.values(out)) v.ctr = v.exposures ? Math.round((v.clicks / v.exposures) * 1000) / 1000 : null;
  return out;
}

export function summarize(events, users, days = 14) {
  const analyze = (evs) => analyzeExperiment(evs, { conversionEvent: "kpi_click" });
  const cumulative = [];
  for (let d = 1; d <= days; d++) {
    const r = analyze(events.filter((e) => e.day <= d));
    cumulative.push({
      day: d,
      A: { users: r.variants.A.users, rate: r.variants.A.rate },
      B: { users: r.variants.B.users, rate: r.variants.B.rate },
      pValue: Math.round(r.test.pValue * 1000) / 1000,
    });
  }
  const week = (w) => events.filter((e) => e.day > (w - 1) * 7 && e.day <= w * 7);
  const segments = [...new Set(users.map((u) => u.segment))].map((segment) => {
    const evs = events.filter((e) => e.segment === segment);
    const u = users.find((x) => x.segment === segment);
    return { segment, visitProb: u.visitProb, clickProb: u.clickProb, ...visitCtr(evs) };
  });
  return {
    final: analyze(events),
    visitLevel: visitCtr(events),
    weeks: { week1: visitCtr(week(1)), week2: visitCtr(week(2)) },
    returning: Object.fromEntries(
      ["A", "B"].map((v) => {
        const firstWeek = new Set(week(1).filter((e) => e.variant === v && e.event === "exposure").map((e) => e.user));
        const back = new Set(week(2).filter((e) => e.variant === v && firstWeek.has(e.user)).map((e) => e.user));
        return [v, { week1Users: firstWeek.size, returnedWeek2: back.size, rate: firstWeek.size ? Math.round((back.size / firstWeek.size) * 1000) / 1000 : null }];
      }),
    ),
    cumulative,
    segments,
  };
}

if (process.argv[1]?.endsWith("two-week.mjs")) {
  const API_BASE = process.env.API_BASE;
  if (!API_BASE) throw new Error("API_BASE 환경 변수가 필요합니다");
  const perSegment = Number(process.argv[2] ?? 30);
  const dir = "experiments/kpi-layout/feedback";
  const feedback = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));

  const users = [];
  for (const fb of feedback) {
    for (let i = 0; i < perSegment; i++) {
      const user = `sim-${fb.id}-${String(i).padStart(3, "0")}`;
      const res = await fetch(`${API_BASE}/api/flags?user=${user}`);
      if (!res.ok) throw new Error(`/api/flags ${res.status}`);
      const { experiments } = await res.json();
      users.push({ user, segment: fb.id, variant: experiments.kpi_layout, visitProb: Math.min(1, fb.visitsPerWeek / 7), clickProb: fb.clickLikelihood });
    }
  }
  const events = simulate(users);
  console.log(JSON.stringify({ start: START, days: 14, usersPerSegment: perSegment, totalUsers: users.length, totalEvents: events.length, ...summarize(events, users) }, null, 2));
}
