# 12주차 — Shift-Left 테스트 자동화

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew#-테스트-shift-left
```

README "테스트" 섹션에서 테스트 코드, CI 결과, TDD 커밋 기록으로 이어집니다.

## 요구사항별 증빙

### 1. 단위 테스트 커버리지 80% 이상 + CI 자동 실행

| 항목 | 증빙 |
|---|---|
| 테스트 프레임워크 | Node 내장 `node:test` (Jest와 같은 역할, 의존성 없음) — [`test/`](https://github.com/HC1ab/example_RunCrew/tree/main/test) 91개 |
| 측정 범위 | `scripts/**`, `worker/**` 전체 (11주차까지는 `scripts/dora/**`만) — [`package.json`](https://github.com/HC1ab/example_RunCrew/blob/main/package.json) `test:coverage` |
| 결과 | **라인 98.80% · 브랜치 96.17% · 함수 98.75%** (기준 80%, 미달이면 CI 실패) |
| CI 실행 | [PR #75 Build job](https://github.com/HC1ab/example_RunCrew/actions/runs/48436444032/job/148777000278) — 커버리지 표와 `coverage` 아티팩트(lcov), Test job은 Node 20·22·24 × Ubuntu·Windows·macOS |

### 2. TDD(Red → Green → Refactor)로 핵심 기능 5개 이상

A/B 실험 분석 모듈 [`scripts/experiment/stats.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/scripts/experiment/stats.mjs)를 테스트 먼저 작성하며 만들었습니다 ([`test/stats.test.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/test/stats.test.mjs)). 13주차 실험 결과 판단에 그대로 씁니다.

#### TDD 커밋 기록

각 단계에서 `node --test test/stats.test.mjs`를 실행한 결과입니다. Red 커밋은 테스트와 미구현 stub(`throw new Error("not implemented")`)만 담고 있습니다.

| # | 기능 | Red | Green | Refactor |
|---|---|---|---|---|
| 1 | 정규분포 CDF·분위수 | [`176af19`](https://github.com/HC1ab/example_RunCrew/commit/176af19) 0 통과 / 3 실패 | [`7959ce3`](https://github.com/HC1ab/example_RunCrew/commit/7959ce3) 3 / 0 | [`e7a5bc7`](https://github.com/HC1ab/example_RunCrew/commit/e7a5bc7) 다항식 계산을 `horner`로 통일, 3 / 0 |
| 2 | Wilson 신뢰구간 | [`276b9f4`](https://github.com/HC1ab/example_RunCrew/commit/276b9f4) 3 / 3 | [`f8b8cc9`](https://github.com/HC1ab/example_RunCrew/commit/f8b8cc9) 6 / 0 | — |
| 3 | 두 비율 z-검정 | [`be2a97c`](https://github.com/HC1ab/example_RunCrew/commit/be2a97c) 6 / 3 | [`441af36`](https://github.com/HC1ab/example_RunCrew/commit/441af36) 9 / 0 | — |
| 4 | 필요 표본 수 | [`e9ba7a1`](https://github.com/HC1ab/example_RunCrew/commit/e9ba7a1) 9 / 3 | [`3df3844`](https://github.com/HC1ab/example_RunCrew/commit/3df3844) 12 / 0 | — |
| 5 | SRM(표본 비율 불일치) 검사 | [`be5892e`](https://github.com/HC1ab/example_RunCrew/commit/be5892e) 12 / 3 | [`6d5a885`](https://github.com/HC1ab/example_RunCrew/commit/6d5a885) 15 / 0 | — |
| 6 | 이벤트 로그 실험 분석 (1~5 조합) | [`dda5d2d`](https://github.com/HC1ab/example_RunCrew/commit/dda5d2d) 15 / 3 | [`0d53e7f`](https://github.com/HC1ab/example_RunCrew/commit/0d53e7f) 18 / 0 | [`aa9e526`](https://github.com/HC1ab/example_RunCrew/commit/aa9e526) 판정 규칙을 `decide`로 분리, 18 / 0 |

직접 재현:

```bash
git checkout 176af19 && node --test test/stats.test.mjs   # red: 3 실패
git checkout 7959ce3 && node --test test/stats.test.mjs   # green: 3 통과
git checkout main
```

### 3. (선택) Playwright E2E + 실패 시 스크린샷 아티팩트

| 항목 | 증빙 |
|---|---|
| 시나리오 | [`e2e/dashboard.spec.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/e2e/dashboard.spec.mjs) — 베타 사용자 → B variant·점검 배너·레벨 기준표 표시 → 노출 이벤트 → KPI 카드 클릭 → 클릭 이벤트·문서 이동. 외부 네트워크는 `page.route`로 고정 |
| 설정 | [`playwright.config.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/playwright.config.mjs) `screenshot: "only-on-failure"`, `trace: "retain-on-failure"` |
| 워크플로우 | [`e2e.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/e2e.yml) — 실패하면 `test-results/`·`playwright-report/` 업로드 |
| 성공 실행 | [PR #75 e2e](https://github.com/HC1ab/example_RunCrew/actions/runs/48436444375) |
| 실패 → 스크린샷 아티팩트 | [실행 48436814164](https://github.com/HC1ab/example_RunCrew/actions/runs/48436814164) (`force_fail=true`) → 아티팩트 `e2e-failure-48436814164` (스크린샷·트레이스·리포트 1.2MB) |

### 4. (선택) 레거시 코드 테스트 보강 → 리팩토링 안정성 검증

| 단계 | 증빙 |
|---|---|
| 대상 | [`scripts/dora-metrics.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/scripts/dora-metrics.mjs) — 4주차부터 운영 중이지만 테스트가 없던 수집 CLI (환경 변수, 파일 쓰기, 종료 코드가 섞여 있음) |
| ① 특성화 테스트 | [`dd0164b`](https://github.com/HC1ab/example_RunCrew/commit/dd0164b) [`test/dora-cli.test.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/test/dora-cli.test.mjs) — 실제 프로세스로 실행하고 `--import`로 전역 fetch를 가짜 GitHub API로 바꿔 현재 동작 3가지 고정 (기대값도 실제 동작에서 기록) |
| ② 리팩토링 | [`eca2c82`](https://github.com/HC1ab/example_RunCrew/commit/eca2c82) 로직을 [`scripts/dora/cli.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/scripts/dora/cli.mjs)로 분리, fetch·시각·로그 주입. 진입점은 설정 읽기와 종료 코드만 |
| ③ 안정성 검증 | 특성화 테스트를 **한 줄도 바꾸지 않고** 통과 + 새 단위 테스트 [`test/cli.test.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/test/cli.test.mjs) 5개. CLI 커버리지 0% → 100% |

## 진행 중 생긴 문제

- **main 배포 실패** ([PR #76](https://github.com/HC1ab/example_RunCrew/pull/76)): #75 머지 직후 Pages 배포가 `No artifacts named "github-pages"`로 실패했고 재실행·새 실행 모두 재현됨. Pages 아티팩트를 Build job에서 올리도록 바꿔 해결. 실패한 배포 3건은 DORA 변경 실패율에 그대로 반영됨

## 캡처해 둘 것

1. PR #75 Build job 로그의 커버리지 표
2. 커밋 목록에서 `[red]` → `[green]` → `[refactor]` 순서 (`git log --oneline`)
3. Red 커밋에서 테스트 실패, Green 커밋에서 통과하는 터미널 화면 (위 재현 명령)
4. E2E 실패 실행의 아티팩트 목록과 스크린샷 (`test-failed-1.png`)
5. 특성화 테스트 커밋 → 리팩토링 커밋 diff (테스트 파일 변경 없음)
