// A/B 실험 분석용 통계 함수 (TDD로 작성: test/stats.test.mjs)

// 계수 [c0, c1, ..., cn]의 다항식 c0·xⁿ + … + cn 값을 Horner 방식으로 계산
const horner = (coeffs, x) => coeffs.reduce((acc, c) => acc * x + c, 0);

// 표준정규분포 누적분포함수. Abramowitz–Stegun 7.1.26 근사 (오차 < 1.5e-7)
export function normalCdf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const poly = t * horner([1.061405429, -1.453152027, 1.421413741, -0.284496736, 0.254829592], t);
  const erf = 1 - poly * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

// 표준정규분포 분위수(역함수). Acklam 근사 (상대오차 < 1.2e-9)
export function normalQuantile(p) {
  if (!(p > 0 && p < 1)) throw new RangeError(`p must be in (0, 1): ${p}`);
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;

  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return horner(c, q) / horner([...d, 1], q);
  }
  if (p > 1 - low) return -normalQuantile(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return (horner(a, r) * q) / horner([...b, 1], r);
}

export function wilsonInterval() {
  throw new Error("not implemented");
}
