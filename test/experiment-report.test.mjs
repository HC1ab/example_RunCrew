import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatExperimentReport } from "../scripts/experiment/report.mjs";

const stats = (days) => ({
  experiment: "kpi_layout",
  description: "가설",
  variants: ["A", "B"],
  events: ["exposure", "kpi_click"],
  days,
});
const day = (date, aN, aC, bN, bC) => ({ date, A: { exposure: aN, kpi_click: aC }, B: { exposure: bN, kpi_click: bC } });
const NOW = new Date("2026-12-14T00:00:00Z");

describe("formatExperimentReport", () => {
  it("데이터가 없으면 데이터 부족으로 판정한다", () => {
    const r = formatExperimentReport(stats([]), { now: NOW });
    assert.match(r.decision, /데이터 부족/);
    assert.match(r.markdown, /주간 리포트 \(2026-12-14\)/);
  });

  it("유의한 차이면 우세한 variant를 판정한다", () => {
    const r = formatExperimentReport(stats([day("2026-12-10", 500, 150, 500, 200), day("2026-12-11", 500, 150, 500, 200)]), { now: NOW });
    assert.equal(r.decision, "B 우세 (유의)");
    assert.deepEqual(r.groups.A, { n: 1000, successes: 300 });
    assert.match(r.markdown, /\| B \| 1000 \| 400 \| 40\.0%/);
  });

  it("--from 이전 날짜는 빼고, 노출이 한쪽으로 쏠리면 무효", () => {
    const r = formatExperimentReport(stats([day("2026-12-01", 999, 999, 0, 0), day("2026-12-10", 600, 60, 400, 40)]), { from: "2026-12-10", now: NOW });
    assert.equal(r.groups.A.n, 600);
    assert.match(r.decision, /^무효/);
  });

  it("차이가 작으면 계속 수집, 클릭이 노출보다 많아도 노출 수로 자른다", () => {
    const r = formatExperimentReport(stats([day("2026-12-10", 100, 30, 100, 33), day("2026-12-11", 2, 5, 2, 0)]), { now: NOW });
    assert.match(r.decision, /계속 수집/);
    assert.ok(r.groups.A.successes <= r.groups.A.n);
    assert.match(r.markdown, /\| 2026-12-11 \| 2 \| 5 \| 2 \| 0 \|/);
  });
});
