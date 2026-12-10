# 사용자 시나리오 → 코드 (Build)

13주차 실험 사이클의 출발점입니다. 11주차 실험 `kpi_layout` v1(레벨 배지 강조)은 "카드 클릭이 늘어나는가"만 봤고, 가상 사용자 200명 기준으로 차이가 유의하지 않았습니다. 그래서 대시보드 사용자 시나리오를 다시 쓰고, 거기서 나온 기능을 B variant v2로 만들었습니다.

## 시나리오

| ID | 사용자 | 상황 | 원하는 것 | 지금 대시보드의 문제 |
|---|---|---|---|---|
| S1 | 크루 개발 리드 | 월요일 회의 전에 3분 동안 대시보드를 본다 | "다음에 무엇을 개선해야 하는지" 바로 안다 | 등급(High)은 보이지만 다음 등급까지 얼마나 남았는지는 기준표를 따로 봐야 안다 |
| S2 | 처음 온 팀원 | DORA 지표를 잘 모른다 | 숫자가 좋은지 나쁜지 한눈에 안다 | 작은 배지가 설명 문장 사이에 묻혀 있다 |
| S3 | 운영 담당 | 장애 대응 후 MTTR이 어떻게 됐는지 확인한다 | 등급이 바뀌었는지, 유지 중인지 안다 | Elite여도 "유지 중"이라는 확인이 없다 |

## 시나리오에서 나온 코드

| 시나리오 | 구현 | 위치 |
|---|---|---|
| S1 | 지표마다 **다음 등급까지 남은 거리**를 계산 (`nextLevel`: "Elite까지 주 4.9회 더 배포", "High까지 실패율 3%p 감소" 등) | [`scripts/dora/metrics.mjs`](../../scripts/dora/metrics.mjs), 테스트 [`test/metrics.test.mjs`](../../test/metrics.test.mjs) |
| S1·S3 | B variant v2 카드에 🎯 다음 등급 안내 / 🏆 최고 등급 유지 중 표시 | [`dashboard/index.html`](../../dashboard/index.html) `renderKpis` |
| S2 | (v1에서 유지) 레벨 배지를 값 위에 크게 | 같음 |
| 측정 | 실제 운영 이벤트를 날짜·variant별로 집계 (`/api/experiments/kpi_layout/stats`) | [`worker/src/flags.mjs`](../../worker/src/flags.mjs) `countEvent` |

화면: [variant A](screens/variant-A.png) · [variant B v2](screens/variant-B.png) (평가용 고정 데이터, 차트는 비워 둠)

## 가설 (v2)

> **다음 등급까지 남은 거리를 보여주면(B) 사용자가 지표를 더 자주 확인하고, 카드를 눌러 상세 설명을 보는 비율이 오른다.**

- 핵심 지표: KPI 카드 클릭률 (노출 대비 `kpi_click`)
- 보조 지표: 2주 동안 다시 방문한 사용자 비율
- 성공 기준: 클릭률 차이가 통계적으로 유의(p < 0.05)하고 B가 높음, SRM 없음
