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

// 성공 비율의 Wilson 점수 신뢰구간. 표본이 작거나 비율이 0·1에 가까워도 0~1을 벗어나지 않는다
export function wilsonInterval(successes, n, confidence = 0.95) {
  if (!(n > 0) || successes < 0 || successes > n) throw new RangeError(`invalid sample: ${successes}/${n}`);
  const z = normalQuantile(1 - (1 - confidence) / 2);
  const rate = successes / n;
  const denom = 1 + (z * z) / n;
  const center = (rate + (z * z) / (2 * n)) / denom;
  const margin = (z * Math.sqrt((rate * (1 - rate)) / n + (z * z) / (4 * n * n))) / denom;
  return { rate, low: Math.max(0, center - margin), high: Math.min(1, center + margin) };
}

// 두 그룹 성공 비율 차이(B − A)의 양측 z-검정 (합동 비율 사용)
export function twoProportionTest(a, b, alpha = 0.05) {
  const pa = a.successes / a.n;
  const pb = b.successes / b.n;
  const pooled = (a.successes + b.successes) / (a.n + b.n);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / a.n + 1 / b.n));
  const diff = pb - pa;
  if (se === 0) return { diff, z: 0, pValue: 1, significant: false };
  const z = diff / se;
  const pValue = 2 * (1 - normalCdf(Math.abs(z)));
  return { diff, z, pValue, significant: pValue < alpha };
}

// 기준 비율에서 mde(절대 %p)만큼의 차이를 검출하는 데 필요한 variant당 표본 수 (양측 검정)
export function sampleSizePerVariant({ baseline, mde, alpha = 0.05, power = 0.8 }) {
  const target = baseline + mde;
  if (!(mde > 0) || !(baseline > 0) || !(target < 1)) throw new RangeError(`invalid baseline/mde: ${baseline}/${mde}`);
  const avg = (baseline + target) / 2;
  const zAlpha = normalQuantile(1 - alpha / 2);
  const zPower = normalQuantile(power);
  const numerator =
    zAlpha * Math.sqrt(2 * avg * (1 - avg)) + zPower * Math.sqrt(baseline * (1 - baseline) + target * (1 - target));
  return Math.ceil((numerator * numerator) / (mde * mde));
}

// Sample Ratio Mismatch: 실제 variant 인원이 설계 비율과 다른지 카이제곱 검정으로 확인한다.
// 업계 관행대로 p < 0.001이면 할당·추적 버그로 보고 실험 결과를 믿지 않는다.
// shortcut: variant 2개(자유도 1)만 지원, 3개 이상 실험이 생기면 카이제곱 분포 CDF를 일반화
export function srmCheck(observed, ratio = [0.5, 0.5]) {
  if (observed.length !== 2 || ratio.length !== 2) throw new RangeError("srmCheck supports exactly 2 variants");
  const total = observed[0] + observed[1];
  const chiSquare = observed.reduce((sum, o, i) => {
    const expected = total * ratio[i];
    return sum + ((o - expected) ** 2) / expected;
  }, 0);
  const pValue = 2 * (1 - normalCdf(Math.sqrt(chiSquare)));
  return { chiSquare, pValue, mismatch: pValue < 0.001 };
}

// 실험 이벤트 로그({ user, variant, event, clientVariantMismatch? }[])를 사용자 기준으로 집계해 결론을 낸다.
// - 노출(exposure)된 사용자만 분모에 넣고, 노출 없이 들어온 전환과 variant 불일치 이벤트는 제외한다
// - SRM이면 결과를 믿지 않고, 유의하지 않으면 mde를 검출하는 데 필요한 표본 수를 함께 돌려준다
export function analyzeExperiment(events, { conversionEvent, exposureEvent = "exposure", variants = ["A", "B"], mde = 0.1 } = {}) {
  const exposed = new Map(variants.map((v) => [v, new Set()]));
  const converted = new Map(variants.map((v) => [v, new Set()]));
  const excluded = { withoutExposure: 0, variantMismatch: 0 };

  for (const e of events) {
    if (e.clientVariantMismatch) excluded.variantMismatch++;
    else if (e.event === exposureEvent) exposed.get(e.variant)?.add(e.user);
  }
  for (const e of events) {
    if (e.event !== conversionEvent || e.clientVariantMismatch) continue;
    if (exposed.get(e.variant)?.has(e.user)) converted.get(e.variant).add(e.user);
    else excluded.withoutExposure++;
  }

  const summary = Object.fromEntries(
    variants.map((v) => {
      const users = exposed.get(v).size;
      const conversions = converted.get(v).size;
      return [v, { users, conversions, ...(users ? wilsonInterval(conversions, users) : { rate: null, low: null, high: null }) }];
    }),
  );
  const [a, b] = variants.map((v) => ({ successes: summary[v].conversions, n: summary[v].users }));
  const test = twoProportionTest(a, b);
  const srm = srmCheck([a.n, b.n]);
  const baseline = summary[variants[0]].rate;
  const requiredPerVariant = baseline > 0 && baseline + mde < 1 ? sampleSizePerVariant({ baseline, mde }) : null;

  const decision = decide({ srm, test, variants, requiredPerVariant, smallest: Math.min(a.n, b.n) });
  return { variants: summary, test, srm, excluded, requiredPerVariant, decision };
}

// 판정 규칙: SRM이면 무효 → 유의하면 높은 쪽 → 아니면 결론 없음(필요 표본 수 안내)
function decide({ srm, test, variants: [control, treatment], requiredPerVariant, smallest }) {
  if (srm.mismatch) return "무효 (표본 비율 불일치: 할당 또는 추적 오류 확인)";
  if (test.significant) return test.diff > 0 ? `${treatment} 채택` : `${control} 유지`;
  return `결론 없음 (variant당 ${requiredPerVariant ?? "?"}명 필요, 현재 ${smallest}명)`;
}
