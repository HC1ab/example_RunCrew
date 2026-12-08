# 7주차 — CI 워크플로우 (Lint/Test · Matrix · Secrets · Build→Test→Deploy)

## 제출 링크 (워크플로우 yml + Actions 실행 내역)

```
https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/ci.yml
https://github.com/HC1ab/example_RunCrew/actions/workflows/ci.yml
```

## 요구사항별 증빙

| 요구사항 | 증빙 |
|---|---|
| Node.js 프로젝트 | [`package.json`](https://github.com/HC1ab/example_RunCrew/blob/main/package.json) — DORA 지표 수집 도구 (ESLint, `node:test` 테스트 35개, 커버리지 80% 기준) |
| **Lint/Test 자동 실행** | `ci.yml`의 Lint → Test job, PR·main push마다 실행 |
| **Matrix (버전/OS)** | Node 20·22·24 × Ubuntu·Windows·macOS — 첫 구성 실행 [43591028537](https://github.com/HC1ab/example_RunCrew/actions/runs/43591028537) (9개 조합 모두 성공) |
| **Secrets로 민감정보 주입** | `DISCORD_WEBHOOK_URL`을 `env`로만 전달, 로그에 `***`로 가려짐 — 실행 [43684252714](https://github.com/HC1ab/example_RunCrew/actions/runs/43684252714) Notify job |
| **Build → Test → Deploy 의존성** | `needs`: Lint → Test → Build → Deploy → Notify |
| **아티팩트 업로드/다운로드** | Build가 `site`·`coverage` 업로드, Deploy가 `site` 다운로드 후 GitHub Pages 배포 — main 실행 [43591338021](https://github.com/HC1ab/example_RunCrew/actions/runs/43591338021) |
| 관련 PR | [#27](https://github.com/HC1ab/example_RunCrew/pull/27) Node 패키지·테스트, [#31](https://github.com/HC1ab/example_RunCrew/pull/31) CI/CD 파이프라인 |

## 캡처해 둘 것

1. 실행 43591028537의 job 그래프 (Lint → Test 9개 → Build)
2. 실행 43591338021의 Artifacts 영역 (`site`, `coverage`)
3. Notify job 로그의 `DISCORD_WEBHOOK_URL: ***` 줄과 Discord에 온 알림 메시지

## 주의

- 현재 `ci.yml`은 [8주차](week08.md) 최적화가 반영된 버전입니다 (Matrix는 Reusable Workflow로 분리). 7주차 시점 구성은 PR #31의 파일에서 볼 수 있습니다.
