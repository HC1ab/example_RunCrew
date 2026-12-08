# 8주차 — CI 최적화 (Matrix 확장 · Reusable/Composite · 캐싱 측정 · 선택적 배포)

## 제출 링크 (최적화 전후 비교 리포트 포함)

```
https://github.com/HC1ab/example_RunCrew/blob/main/docs/ci-optimization-report.md
```

## 요구사항별 증빙

| 요구사항 | 증빙 |
|---|---|
| **Matrix 확장** | [`reusable-node-test.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/reusable-node-test.yml) — `include`: Ubuntu + Node current (experimental, `continue-on-error`), `exclude`: macOS + Node 20 |
| **Reusable Workflow** | 같은 파일 (`workflow_call`, OS·Node 목록·캐시 전략 입력) |
| **Composite Action** | [`.github/actions/setup-node-project/action.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/actions/setup-node-project/action.yml) — Node 설치 + 의존성 캐시 + `npm ci` |
| **캐싱 전후 실행 시간·개선률** | [리포트](https://github.com/HC1ab/example_RunCrew/blob/main/docs/ci-optimization-report.md) — none / npm / node_modules 각 3회 실측. node_modules 캐시: 설치 단계 −6.5%, Windows −22.9%. npm 캐시는 오히려 +22.3% |
| **변경 파일 감지 + 선택적 배포** | `ci.yml`의 `Detect changes` (paths-filter, SHA 고정) → 코드/대시보드 변경 시에만 Lint·Test·Build·Deploy. 문서 전용 PR: job 11개 → 2개, job 시간 −95.8% ([실행 43593572881](https://github.com/HC1ab/example_RunCrew/actions/runs/43593572881)) |
| **브랜치/PR 조건** | Deploy는 main push + 빌드 성공 + 변경 있음일 때만, PR에서는 배포 없음 |
| 결정 기록 | [ADR-0004 선택적 배포](https://github.com/HC1ab/example_RunCrew/blob/main/docs/adr/0004-deploy-only-on-code-or-site-changes.md), [ADR-0005 캐시 전략](https://github.com/HC1ab/example_RunCrew/blob/main/docs/adr/0005-cache-node-modules-instead-of-npm-cache.md) |
| 관련 PR | [#33](https://github.com/HC1ab/example_RunCrew/pull/33) 최적화, [#34](https://github.com/HC1ab/example_RunCrew/pull/34) 리포트 |

## 캡처해 둘 것

1. 문서 전용 PR 실행(43593572881): `Detect changes`와 `CI Result`만 실행되고 나머지는 skipped인 화면
2. 리포트의 캐시 전략 비교 표

## 주의

- 캐싱 개선률이 작습니다(의존성 80개). 리포트에 원인과 측정의 한계(반복 3회, 1초 단위)를 그대로 적었습니다.
