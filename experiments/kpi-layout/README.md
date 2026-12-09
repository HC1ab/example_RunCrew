# 실험 `kpi_layout` — KPI 카드 레벨 배지 강조

| 항목 | 내용 |
|---|---|
| 가설 | 레벨 배지를 값 위에 크게 보여주면(B) 사용자가 KPI 카드를 눌러 지표 설명을 더 많이 본다 |
| Variant | **A** 기존 카드 (값 아래 작은 배지) · **B** 배지를 값 위에 크게 |
| 할당 | `FNV-1a("kpi_layout:" + 사용자 ID) % 2` — 서버([`flags.mjs`](../../worker/src/flags.mjs))가 계산, 저장소 없이 같은 사용자는 항상 같은 variant |
| 이벤트 | `exposure` (카드 표시), `kpi_click` (카드 클릭) → `POST /api/events` → Workers Logs |
| 지표 | 클릭률 = `kpi_click` 사용자 수 / `exposure` 사용자 수 |

## 실행 로그 ([`log.json`](log.json))

[`simulate.mjs`](../../scripts/experiment/simulate.mjs)가 **가상 사용자 200명**으로 운영 중인 DORA API를 실제 호출한 결과입니다 (2026-12-10). 클릭 여부는 실제 사용자 행동이 아니라 시드 고정 난수(A 30%, B 40%)로 만든 가상 데이터입니다.

| 검사 | 결과 |
|---|---|
| 할당 일관성: 같은 사용자에게 `/api/flags`를 두 번 요청 → 같은 variant | ✅ 200/200 |
| 서버가 이벤트에 기록한 variant = 클라이언트가 받은 variant | ✅ 200/200 |
| 클릭 이벤트 접수 (202) | ✅ 전부 |
| variant 분할 | A 100명 · B 100명 |
| `dashboard_level_guide` 20% 롤아웃 | 35/200 (17.5%) |

| Variant | 노출 | 클릭 | 클릭률 |
|---|---|---|---|
| A | 100 | 36 | 36% |
| B | 100 | 39 | 39% |

## 해석

- 차이 3%p는 두 비율 z-검정으로 z ≈ 0.44라서 **유의하지 않습니다**. 표본이 작아 가상 확률의 차이(10%p)도 다 드러나지 않았습니다.
- 이 실행의 목적은 효과 측정이 아니라 **할당 일관성과 이벤트 추적 경로 검증**이며, 그 부분은 모두 통과했습니다.
- 실제 효과를 보려면 실사용자 노출을 쌓고, Workers Logs에서 `type = experiment_event`를 variant별로 집계합니다. 10%p 차이를 검출하려면 variant당 수백 명 규모가 필요합니다.
