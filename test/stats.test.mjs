import assert from "node:assert/strict";
import { describe, it } from "node:test";

import * as stats from "../scripts/experiment/stats.mjs";

const close = (actual, expected, tol = 1e-3) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} ≉ ${expected}`);

describe("1. 정규분포 normalCdf / normalQuantile", () => {
  it("알려진 값과 일치한다", () => {
    close(stats.normalCdf(0), 0.5);
    close(stats.normalCdf(1.96), 0.975);
    close(stats.normalCdf(-1.645), 0.05);
    close(stats.normalQuantile(0.975), 1.96);
    close(stats.normalQuantile(0.8), 0.8416);
  });

  it("서로 역함수다", () => {
    for (const p of [0.01, 0.1, 0.5, 0.9, 0.999]) close(stats.normalCdf(stats.normalQuantile(p)), p, 1e-6);
  });

  it("범위 밖 확률은 거부한다", () => {
    assert.throws(() => stats.normalQuantile(0), RangeError);
    assert.throws(() => stats.normalQuantile(1), RangeError);
  });
});

describe("2. 비율 신뢰구간 wilsonInterval", () => {
  it("알려진 값과 일치한다 (36/100, 95%)", () => {
    const ci = stats.wilsonInterval(36, 100);
    close(ci.rate, 0.36);
    close(ci.low, 0.2722, 1e-3);
    close(ci.high, 0.4583, 1e-3);
  });

  it("0건·전부여도 0~1 범위를 벗어나지 않는다", () => {
    const zero = stats.wilsonInterval(0, 20);
    assert.equal(zero.low, 0);
    assert.ok(zero.high > 0 && zero.high < 0.2);
    assert.ok(stats.wilsonInterval(20, 20).high <= 1);
  });

  it("표본이 없거나 성공이 표본보다 많으면 거부한다", () => {
    assert.throws(() => stats.wilsonInterval(0, 0), RangeError);
    assert.throws(() => stats.wilsonInterval(5, 3), RangeError);
  });
});

describe("3. 두 비율 차이 검정 twoProportionTest", () => {
  it("차이가 작으면 유의하지 않다 (36/100 vs 39/100)", () => {
    const t = stats.twoProportionTest({ successes: 36, n: 100 }, { successes: 39, n: 100 });
    close(t.diff, 0.03);
    close(t.z, 0.438, 1e-2);
    assert.ok(t.pValue > 0.6 && t.pValue < 0.7, `p=${t.pValue}`);
    assert.equal(t.significant, false);
  });

  it("차이가 크면 유의하다 (300/1000 vs 400/1000)", () => {
    const t = stats.twoProportionTest({ successes: 300, n: 1000 }, { successes: 400, n: 1000 });
    assert.ok(t.pValue < 0.001);
    assert.equal(t.significant, true);
    assert.ok(t.z > 0, "B가 높으면 z는 양수");
  });

  it("두 그룹 모두 0% 또는 100%면 p=1", () => {
    assert.equal(stats.twoProportionTest({ successes: 0, n: 10 }, { successes: 0, n: 10 }).pValue, 1);
  });
});

describe("4. 필요 표본 수 sampleSizePerVariant", () => {
  it("기준 30% → 40% (10%p), α=0.05, 검정력 80%면 variant당 356명", () => {
    assert.equal(stats.sampleSizePerVariant({ baseline: 0.3, mde: 0.1 }), 356);
  });

  it("검출하려는 차이가 작을수록, 검정력이 높을수록 더 많이 필요하다", () => {
    const base = stats.sampleSizePerVariant({ baseline: 0.3, mde: 0.1 });
    assert.ok(stats.sampleSizePerVariant({ baseline: 0.3, mde: 0.05 }) > base * 3);
    assert.ok(stats.sampleSizePerVariant({ baseline: 0.3, mde: 0.1, power: 0.9 }) > base);
  });

  it("말이 안 되는 입력은 거부한다", () => {
    assert.throws(() => stats.sampleSizePerVariant({ baseline: 0.3, mde: 0 }), RangeError);
    assert.throws(() => stats.sampleSizePerVariant({ baseline: 0.95, mde: 0.1 }), RangeError);
  });
});

describe("5. 표본 비율 불일치 검사 srmCheck", () => {
  it("50:50 설계에서 100:100이면 정상", () => {
    const r = stats.srmCheck([100, 100]);
    assert.equal(r.chiSquare, 0);
    assert.equal(r.mismatch, false);
  });

  it("50:50 설계에서 600:400이면 할당 오류로 본다", () => {
    const r = stats.srmCheck([600, 400]);
    close(r.chiSquare, 40);
    assert.ok(r.pValue < 0.001);
    assert.equal(r.mismatch, true);
  });

  it("설계 비율을 지정할 수 있다 (90:10)", () => {
    assert.equal(stats.srmCheck([905, 95], [0.9, 0.1]).mismatch, false);
  });
});

describe("6. 실험 분석 analyzeExperiment", () => {
  const events = (variant, users, clickers, prefix) =>
    Array.from({ length: users }, (_, i) => [
      { user: `${prefix}${i}`, variant, event: "exposure" },
      ...(i < clickers ? [{ user: `${prefix}${i}`, variant, event: "kpi_click" }] : []),
    ]).flat();

  it("사용자 기준으로 집계하고 중복 이벤트는 한 번만 센다", () => {
    const log = [...events("A", 10, 3, "a"), ...events("B", 10, 5, "b"), { user: "a0", variant: "A", event: "kpi_click" }, { user: "a0", variant: "A", event: "exposure" }];
    const r = stats.analyzeExperiment(log, { conversionEvent: "kpi_click" });
    assert.deepEqual([r.variants.A.users, r.variants.A.conversions], [10, 3]);
    assert.deepEqual([r.variants.B.users, r.variants.B.conversions], [10, 5]);
  });

  it("노출 없이 들어온 전환과 variant 불일치 이벤트는 제외하고 개수를 남긴다", () => {
    const log = [...events("A", 5, 0, "a"), ...events("B", 5, 0, "b"), { user: "ghost", variant: "B", event: "kpi_click" }, { user: "a1", variant: "A", event: "kpi_click", clientVariantMismatch: true }];
    const r = stats.analyzeExperiment(log, { conversionEvent: "kpi_click" });
    assert.equal(r.variants.B.conversions, 0);
    assert.equal(r.variants.A.conversions, 0);
    assert.deepEqual(r.excluded, { withoutExposure: 1, variantMismatch: 1 });
  });

  it("유의한 차이면 B 채택, 아니면 결론 없음과 필요 표본 수, SRM이면 무효", () => {
    const win = stats.analyzeExperiment([...events("A", 1000, 300, "a"), ...events("B", 1000, 400, "b")], { conversionEvent: "kpi_click" });
    assert.equal(win.decision, "B 채택");
    const flat = stats.analyzeExperiment([...events("A", 100, 36, "a"), ...events("B", 100, 39, "b")], { conversionEvent: "kpi_click" });
    assert.match(flat.decision, /^결론 없음/);
    assert.ok(flat.requiredPerVariant > 100);
    const skew = stats.analyzeExperiment([...events("A", 600, 180, "a"), ...events("B", 400, 160, "b")], { conversionEvent: "kpi_click" });
    assert.match(skew.decision, /^무효/);
  });
});
