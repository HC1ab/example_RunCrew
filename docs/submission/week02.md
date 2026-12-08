# 2주차 — DORA 4대 지표 자동 수집 · 대시보드

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew#-dora-metrics
```

README의 DORA Metrics 섹션에 대시보드 링크, 스크린샷, 지표 정의, 자동화 흐름이 모두 있습니다.

## 요구사항별 증빙

| 요구사항 | 증빙 |
|---|---|
| GitHub Actions로 DORA 4대 지표 자동 수집 | [`dora-metrics.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/dora-metrics.yml) — 배포 완료·incident 이슈 변경·매일 00:00 UTC·수동 실행 |
| 지표 계산 코드 | [`scripts/dora/metrics.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/scripts/dora/metrics.mjs), [`scripts/dora/github.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/scripts/dora/github.mjs) |
| Lead Time | 커밋 작성 → 해당 커밋이 포함된 배포 성공 (중앙값, 지표 갱신 커밋 제외) |
| Deployment Frequency | 최근 30일 성공 배포 수 (주당) — GitHub Deployments(`github-pages`) |
| Change Failure Rate | (실패 배포 + `incident` 이슈) / 전체 배포 |
| MTTR | `incident` 이슈 생성 → 닫힘 — 실제 사례 [incident #21](https://github.com/HC1ab/example_RunCrew/issues/21) (복구 9분) |
| 수집된 데이터 | [`dora-metrics` 브랜치의 dora.json](https://github.com/HC1ab/example_RunCrew/blob/dora-metrics/dora.json) |
| **대시보드 (Chart.js)** | https://hc1ab.github.io/example_RunCrew/ |
| **README에 이미지 첨부** | [`docs/images/dora-dashboard.png`](https://github.com/HC1ab/example_RunCrew/blob/main/docs/images/dora-dashboard.png) |
| 관련 PR | [#19](https://github.com/HC1ab/example_RunCrew/pull/19) 수집·대시보드, [#22](https://github.com/HC1ab/example_RunCrew/pull/22) 봇 커밋 제외 수정, [#23](https://github.com/HC1ab/example_RunCrew/pull/23) 동시 실행 충돌 수정 |

## 캡처해 둘 것

1. 대시보드 화면 (4개 지표 카드가 보이게)
2. Actions 탭의 DORA Metrics 실행 성공 화면과 Job Summary

## 참고

- 이후 주차에서 구조가 바뀌었습니다: 배포는 [7주차](week07.md) CI/CD 파이프라인으로 통합, 지표 저장 위치는 `dora-metrics` 데이터 브랜치로 이동 ([ADR-0006](https://github.com/HC1ab/example_RunCrew/blob/main/docs/adr/0006-store-metrics-on-data-branch.md)).
