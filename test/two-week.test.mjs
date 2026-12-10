import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { rng, simulate, summarize, visitCtr } from "../scripts/experiment/two-week.mjs";

const users = [
  ...Array.from({ length: 50 }, (_, i) => ({ user: `a${i}`, segment: "P1", variant: "A", visitProb: 1, clickProb: { A: 0.2, B: 0.8 } })),
  ...Array.from({ length: 50 }, (_, i) => ({ user: `b${i}`, segment: "P1", variant: "B", visitProb: 1, clickProb: { A: 0.2, B: 0.8 } })),
];

describe("2주 시뮬레이션", () => {
  it("시드가 같으면 같은 결과", () => {
    assert.deepEqual(simulate(users, { days: 3 }), simulate(users, { days: 3 }));
    assert.notEqual(rng(1)(), rng(2)());
  });

  it("방문 확률 1이면 매일 모든 사용자가 노출되고, 날짜는 시작일부터 이어진다", () => {
    const events = simulate(users, { days: 2, start: "2026-12-10" });
    const exposures = events.filter((e) => e.event === "exposure");
    assert.equal(exposures.length, 200);
    assert.deepEqual([...new Set(events.map((e) => e.date))], ["2026-12-10", "2026-12-11"]);
  });

  it("방문 확률 0이면 이벤트가 없다", () => {
    assert.equal(simulate([{ ...users[0], visitProb: 0 }]).length, 0);
  });

  it("클릭률은 variant별 클릭 확률을 따른다", () => {
    const ctr = visitCtr(simulate(users, { days: 14 }));
    assert.ok(Math.abs(ctr.A.ctr - 0.2) < 0.05, `A=${ctr.A.ctr}`);
    assert.ok(Math.abs(ctr.B.ctr - 0.8) < 0.05, `B=${ctr.B.ctr}`);
  });

  it("요약: 누적 14일, 주차별, 재방문, 세그먼트, 최종 판정", () => {
    const events = simulate(users);
    const s = summarize(events, users);
    assert.equal(s.cumulative.length, 14);
    assert.ok(s.final.variants.B.rate >= s.final.variants.A.rate);
    assert.ok(s.visitLevel.B.ctr > s.visitLevel.A.ctr);
    assert.equal(s.returning.A.rate, 1);
    assert.ok(s.weeks.week1.A.exposures > 0 && s.weeks.week2.B.exposures > 0);
    assert.equal(s.segments[0].segment, "P1");
  });
});
