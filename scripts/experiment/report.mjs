#!/usr/bin/env node
// 실험 주간 리포트: 운영 DORA API의 /api/experiments/<이름>/stats(일별 이벤트 수)를 받아
// variant별 클릭률, 두 비율 검정, SRM 검사, 일별 추이를 마크다운으로 만든다.
//
// 사용: node scripts/experiment/report.mjs stats.json [--from 2026-12-10] > report.md
import { readFileSync } from "node:fs";

import { srmCheck, twoProportionTest, wilsonInterval } from "./stats.mjs";

const pct = (x) => (x == null ? "-" : `${(x * 100).toFixed(1)}%`);

// shortcut: KV 집계는 사용자 단위가 아니라 이벤트 단위라서 "노출 1회당 클릭"으로 본다,
//           사용자 단위 분석이 필요하면 Workers Logs 원본으로 analyzeExperiment를 돌린다
export function formatExperimentReport(stats, { from, conversion = "kpi_click", exposure = "exposure", now = new Date() } = {}) {
  const days = stats.days.filter((d) => !from || d.date >= from);
  const [control, treatment] = stats.variants;
  const sum = (v, e) => days.reduce((acc, d) => acc + (d[v]?.[e] ?? 0), 0);
  const groups = Object.fromEntries(
    stats.variants.map((v) => [v, { n: sum(v, exposure), successes: Math.min(sum(v, conversion), sum(v, exposure)) }]),
  );
  const a = groups[control];
  const b = groups[treatment];
  const enough = a.n > 0 && b.n > 0;
  const test = enough ? twoProportionTest(a, b) : null;
  const srm = enough ? srmCheck([a.n, b.n]) : null;

  let decision = "데이터 부족 (두 variant 모두 노출이 있어야 판단)";
  if (srm?.mismatch) decision = "무효 — 노출 비율이 50:50에서 크게 벗어남 (할당·추적 확인)";
  else if (test?.significant) decision = test.diff > 0 ? `${treatment} 우세 (유의)` : `${control} 우세 (유의)`;
  else if (test) decision = "차이 없음 (유의하지 않음) — 계속 수집";

  const lines = [
    `## 🧪 실험 \`${stats.experiment}\` 주간 리포트 (${now.toISOString().slice(0, 10)})`,
    "",
    `> ${stats.description}`,
    "",
    `- 집계 기간: ${days[0]?.date ?? "-"} ~ ${days.at(-1)?.date ?? "-"} (${days.length}일, 실제 운영 트래픽만, 시뮬레이션 제외)`,
    `- 판정: **${decision}**`,
    "",
    "| Variant | 노출 | 클릭 | 클릭률 (95% CI) |",
    "|---|---|---|---|",
    ...stats.variants.map((v) => {
      const g = groups[v];
      const ci = g.n ? wilsonInterval(g.successes, g.n) : null;
      return `| ${v} | ${g.n} | ${g.successes} | ${ci ? `${pct(ci.rate)} (${pct(ci.low)} ~ ${pct(ci.high)})` : "-"} |`;
    }),
    "",
  ];
  if (test) {
    lines.push(`- 차이(${treatment} − ${control}): ${(test.diff * 100).toFixed(1)}%p, z = ${test.z.toFixed(2)}, p = ${test.pValue.toFixed(3)}`);
    lines.push(`- SRM: χ² = ${srm.chiSquare.toFixed(2)}, p = ${srm.pValue.toFixed(3)}`, "");
  }
  lines.push("<details><summary>일별 이벤트</summary>", "", "| 날짜 | " + stats.variants.map((v) => `${v} 노출 | ${v} 클릭`).join(" | ") + " |");
  lines.push("|---|" + stats.variants.map(() => "---|---").join("|") + "|");
  for (const d of days) lines.push(`| ${d.date} | ` + stats.variants.map((v) => `${d[v]?.[exposure] ?? 0} | ${d[v]?.[conversion] ?? 0}`).join(" | ") + " |");
  lines.push("", "</details>", "");
  return { decision, groups, test, srm, markdown: lines.join("\n") };
}

if (process.argv[1]?.endsWith("report.mjs")) {
  const [file, flag, from] = process.argv.slice(2);
  const stats = JSON.parse(readFileSync(file, "utf8"));
  process.stdout.write(formatExperimentReport(stats, { from: flag === "--from" ? from : undefined }).markdown);
}
