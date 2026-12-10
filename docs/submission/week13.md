# 13주차 — Lean Startup 실험 운영

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew/tree/main/experiments/kpi-layout
```

폴더 첫 화면(README)의 "v2 실험 문서" 표에서 실험 문서 · 데이터 · 결정 기록으로 이어집니다.

## 요구사항별 증빙

### 1. 사용자 시나리오 기반 코드 생성 · 평가, LLM 페르소나 10명 피드백

| 항목 | 증빙 |
|---|---|
| 시나리오 → 코드 | [scenarios.md](https://github.com/HC1ab/example_RunCrew/blob/main/experiments/kpi-layout/scenarios.md) — S1 "다음에 무엇을 개선할지 바로 알고 싶다" → [`nextLevel`](https://github.com/HC1ab/example_RunCrew/blob/main/scripts/dora/metrics.mjs) (테스트 포함) → 대시보드 B variant v2 |
| 평가 화면 | [variant A](https://github.com/HC1ab/example_RunCrew/blob/main/experiments/kpi-layout/screens/variant-A.png) · [variant B](https://github.com/HC1ab/example_RunCrew/blob/main/experiments/kpi-layout/screens/variant-B.png) (Playwright로 캡처, [`e2e/screens.spec.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/e2e/screens.spec.mjs)) |
| 페르소나 10명 | [personas.json](https://github.com/HC1ab/example_RunCrew/blob/main/experiments/kpi-layout/personas.json) — 역할·DORA 이해도·사용 빈도·기기·목표·태도가 모두 다름 (개발 리드, 주니어, SRE, PM, 학생, CTO, QA, 디자이너, 외부 기여자, 애자일 코치) |
| 수집 방법 | 페르소나마다 독립된 LLM 에이전트 1개가 화면 두 장만 보고(어느 쪽이 새 버전인지 모름) 같은 JSON 양식으로 답함 |
| 결과 | [feedback.md](https://github.com/HC1ab/example_RunCrew/blob/main/experiments/kpi-layout/feedback.md) — B 6명 · A 4명, 반복 주제 7개 / 원본 [feedback/P01~P10.json](https://github.com/HC1ab/example_RunCrew/tree/main/experiments/kpi-layout/feedback) |

### 2. Feature Flag 기반 A/B 테스트 2주 운영 · 핵심 지표 변화

| 항목 | 증빙 |
|---|---|
| Feature Flag · 할당 | 11주차 `kpi_layout` 실험 (서버 해시 할당 50:50) — [`flags.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/worker/src/flags.mjs) |
| 2주 결과 | [two-week.md](https://github.com/HC1ab/example_RunCrew/blob/main/experiments/kpi-layout/two-week.md) — 14일 · 300명 · 일별 누적 p-value · 주차별 · 세그먼트별 |
| 핵심 지표 변화 | 방문당 클릭률 **A 39.3% → B 36.5% (−2.8%p)**, 사용자 단위 55.0% → 64.3% (p=0.156, 유의하지 않음), SRM 정상 |
| ⚠️ 데이터 성격 | 마감 전에 실제 2주를 채울 수 없어 **페르소나가 답한 방문·클릭 패턴으로 시뮬레이션**했고, variant 할당은 운영 API가 실제로 함. 문서 맨 위에 명시 |
| 실제 운영 측정 | 12/10부터 실제 방문자 이벤트를 Workers KV에 날짜·variant별로 집계 중 (`GET /api/experiments/kpi_layout/stats`) |

### 3. (선택) Issues · Projects · Actions로 백로그 · 지표 수집 · 주간 리포팅 자동화

| 항목 | 증빙 |
|---|---|
| 실험 백로그 | [`experiment` 라벨 이슈](https://github.com/HC1ab/example_RunCrew/issues?q=label%3Aexperiment+-label%3Areport) — #78 이번 실험, #80 `kpi_trend`, #81 `kpi_affordance`, #82 UX 수정 (가설 · 근거 · 성공 기준) |
| 지표 수집 | Worker가 `exposure`·`kpi_click`을 KV에 집계, 배포 때 [`ensure-kv.sh`](https://github.com/HC1ab/example_RunCrew/blob/main/worker/ensure-kv.sh)가 네임스페이스를 만들어 연결 |
| 주간 리포트 | [`experiment-report.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/experiment-report.yml) 매주 월 09:10 KST → 클릭률 · Wilson CI · z-검정 · SRM 판정 + 백로그 현황 → 리포트 이슈, 실험 이슈에 링크 댓글. 첫 실행: [#83](https://github.com/HC1ab/example_RunCrew/issues/83) |

### 4. Pivot / Persevere 결정 문서

[decision.md](https://github.com/HC1ab/example_RunCrew/blob/main/experiments/kpi-layout/decision.md) — **Pivot (Zoom-in)**

- H1 배지 강조: 유지 (6/10 선호)
- H2 다음 등급 처방: 기각 (헤비 유저 클릭률 하락, 7명이 압박·근거 부족 지적)
- 왜 Persevere도 Kill도 아닌지, 바로 할 일, 다음 실험, 결정을 다시 볼 조건, 한계

## 캡처 가이드

1. `experiments/kpi-layout` 폴더 README의 "v2 실험 문서" 표
2. feedback.md 페르소나 10명 표
3. two-week.md 핵심 지표 표와 세그먼트 표
4. 리포트 이슈 #83 본문과 Actions 실행 화면
5. decision.md 맨 위 결정과 가설·결과 표
