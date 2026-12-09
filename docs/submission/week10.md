# 10주차 — 멀티 플랫폼 배포 자동화

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew#-멀티-플랫폼-배포
```

README의 "멀티 플랫폼 배포" 섹션에 플랫폼별 라이브 URL, 워크플로우, ADR이 모여 있습니다. 라이브 URL을 따로 내야 하면 운영 대시보드 https://hc1ab.github.io/example_RunCrew/ 와 PR 프리뷰 https://pr-68.runcrew-dashboard.pages.dev 를 씁니다.

## 요구사항별 증빙

### 1. 프런트엔드 자동 배포 + PR 프리뷰 환경

| 항목 | 증빙 |
|---|---|
| 운영 자동 배포 | GitHub Pages — [`ci.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/ci.yml) Deploy job (main 머지 시, 7주차부터 운영) |
| PR 프리뷰 | Cloudflare Pages — `ci.yml` Preview job. Build가 만든 **같은 `site` 아티팩트**를 `pr-<번호>` 브랜치로 배포 |
| 실제 사례 | [PR #68](https://github.com/HC1ab/example_RunCrew/pull/68)의 "🔍 대시보드 프리뷰" 댓글 → https://pr-68.runcrew-dashboard.pages.dev , PR 화면의 `preview` 환경 배포 표시 |
| 실행 기록 | [Preview job](https://github.com/HC1ab/example_RunCrew/actions/runs/48037021908) — 첫 실행에서 프로젝트 생성 → 배포 → 댓글 |

### 2. Docker 기반 배포 파이프라인 전략

| 항목 | 증빙 |
|---|---|
| 설계 문서 | [ADR-0007](https://github.com/HC1ab/example_RunCrew/blob/main/docs/adr/0007-multi-platform-deployment-strategy.md) — 실행 형태별 플랫폼 선택, 이미지 한 번 빌드 → 스모크 테스트 → 같은 이미지 승격, 태그 규칙, 롤백, 검토한 대안(Cloud Run, Cloudflare Containers 등) |
| 구현 연결 | 9주차 [`docker.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/docker.yml) (PR: 빌드·스모크 / main: `sha-*`·`latest` / 태그: `X.Y.Z`) |

### 3. 클라우드 서버리스 배포 자동화 + 헬스체크/모니터링

| 항목 | 증빙 |
|---|---|
| 서버리스 앱 | Cloudflare Workers DORA API — [`worker/src/index.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/worker/src/index.mjs), 테스트 6개 [`test/worker.test.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/test/worker.test.mjs) |
| 배포 자동화 | [`deploy-worker.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/deploy-worker.yml) — main 머지 시 테스트 → `wrangler deploy` → 헬스체크. [첫 배포 실행](https://github.com/HC1ab/example_RunCrew/actions/runs/48229256684) |
| 라이브 URL | [`cloudflare-workers` 환경](https://github.com/HC1ab/example_RunCrew/deployments/cloudflare-workers)의 최신 배포 → `/health`, `/ready`, `/api/metrics` |
| 배포 직후 헬스체크 | `/health`의 `version`이 **방금 배포한 커밋 SHA**와 같아야 성공 (예전 버전이 응답하면 실패) |
| 운영 모니터링 | [`uptime.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/uptime.yml) — 30분마다 Pages·`/health`·`/ready` 확인, 실패 시 `incident` 이슈 + Discord, 회복 시 자동 종료 (DORA MTTR 반영). [성공 실행](https://github.com/HC1ab/example_RunCrew/actions/runs/48229625382) |
| 로그 | Workers Logs 활성화 ([`wrangler.toml`](https://github.com/HC1ab/example_RunCrew/blob/main/worker/wrangler.toml) `[observability]`) |

## 운영 중 발견해서 고친 것

- **업타임 체크가 첫 실행에서 바로 실패** ([PR #69](https://github.com/HC1ab/example_RunCrew/pull/69)): `curl -w` 출력에 줄바꿈이 없어 `read`가 1을 반환했고, Actions 기본 셸(`bash -e`)이 멈췄음. 장애 이슈 단계 전에 멈춰 잘못된 incident는 생기지 않았음
- **Secret 형식 오류**: 처음 등록한 `CLOUDFLARE_ACCOUNT_ID`에 허용되지 않는 문자가 섞여 Preview가 실패 → 32자리 값으로 다시 등록 후 성공

## 캡처해 둘 것

1. PR #68의 프리뷰 댓글과 PR 하단 "deployed to preview" 표시
2. 브라우저에서 연 `pr-68.runcrew-dashboard.pages.dev` 대시보드 (주소창 포함)
3. Deploy Worker 실행의 Health check 단계 로그 (`healthy: … version …`)
4. 브라우저에서 연 Worker `/health`, `/ready` JSON
5. Uptime 실행 Summary의 대상별 상태 표
6. Cloudflare 대시보드 Workers & Pages → `runcrew-dora-api` → Observability(로그) 화면

## 주의

- 운영 대시보드는 GitHub Pages에 그대로 둡니다. DORA 배포 기록(`github-pages` 환경)의 연속성을 지키기 위해서입니다 (ADR-0007).
- 포크 PR과 Dependabot PR에서는 Secret이 없어 프리뷰를 건너뜁니다. Preview는 필수 체크(`CI Result`)에 포함하지 않았습니다.
- Cloudflare Pages 프리뷰는 PR을 닫아도 남습니다.
