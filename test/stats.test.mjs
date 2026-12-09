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
