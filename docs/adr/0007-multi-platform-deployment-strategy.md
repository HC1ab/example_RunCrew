# ADR-0007: 실행 형태별로 배포 플랫폼을 나누고, Docker 이미지는 한 번 빌드해 승격한다

- 상태: 승인됨
- 날짜: 2026-12-08
- 관련: [ADR-0002](0002-use-github-deployments-as-dora-source.md), [ADR-0006](0006-store-metrics-on-data-branch.md), 이슈 #67

## 맥락

RunCrew 저장소에서 배포되는 것은 실행 형태가 서로 다른 세 가지다.

| 산출물 | 실행 형태 | 특징 |
|---|---|---|
| DORA 대시보드 (`dashboard/`) | 정적 파일 | 빌드 결과가 HTML·JSON뿐, 서버가 필요 없음 |
| DORA API (`worker/`) | 요청-응답 | 상태가 없는 읽기 전용 API, 트래픽이 거의 없음 |
| DORA 수집기 (`scripts/dora-metrics.mjs`) | 배치 작업 | 하루 한 번 실행되고 끝남, GitHub 토큰 필요 |

9주차에 수집기를 Docker 이미지(`ghcr.io/hc1ab/runcrew-dora-metrics`)로 만들었다. 10주차에는 이 셋을 어디에, 어떤 파이프라인으로 배포할지 정해야 한다.

## 결정

### 1. 플랫폼은 실행 형태에 맞춘다

| 산출물 | 운영 | PR 프리뷰 | 이유 |
|---|---|---|---|
| 대시보드 | GitHub Pages | Cloudflare Pages `pr-<번호>` | Pages 배포 기록이 DORA 데이터 출처라서(ADR-0002) 운영은 그대로 둔다. GitHub Pages는 PR 프리뷰가 없어 프리뷰만 Cloudflare Pages로 보낸다 |
| API | Cloudflare Workers | (테스트로 대체) | 상태 없는 작은 API에 컨테이너를 상시 띄우는 것은 낭비다. Workers는 무료 플랜에서 콜드 스타트 없이 동작한다 |
| 수집기 | GitHub Actions + Docker 이미지 | PR에서 빌드·스모크 테스트만 | 하루 한 번 도는 배치라서 상시 실행 환경이 필요 없다 |

### 2. Docker 이미지 파이프라인: 한 번 빌드하고 같은 이미지를 승격한다

```
PR ──► build ──► smoke test (이미지를 실제로 실행, dora.json 생성 확인) ──► (push 안 함)
main ─► build ──► smoke test ──► push  sha-<커밋>, latest
tag ──► build ──► smoke test ──► push  1.0.1, 1.0          (같은 커밋이면 같은 다이제스트)
```

- **태그 규칙**: `sha-*`는 변하지 않는 추적용, `latest`는 main 최신, `X.Y.Z`·`X.Y`는 릴리스. 운영에서 실행할 때는 `X.Y.Z`나 다이제스트로 고정한다
- **검증 후 push**: 스모크 테스트를 통과한 이미지만 레지스트리에 올라간다 (`docker.yml`)
- **이미지 최소화**: `node:22-alpine`, 런타임 의존성 0개라 `npm install` 없음, 비루트 실행, `.dockerignore` 허용 목록
- **베이스 이미지 갱신**: Dependabot `docker` 생태계가 주 1회 PR을 만들고, major는 수동 리뷰(9주차 정책)
- **롤백**: 이전 `X.Y.Z` 태그나 `sha-*` 이미지를 그대로 다시 실행한다. 다시 빌드하지 않는다

### 3. 모든 배포에는 확인 단계를 붙인다

| 단계 | 대시보드 | API | 수집기 이미지 |
|---|---|---|---|
| 배포 전 | Lint·Test·커버리지 80% | Worker 단위 테스트 | 스모크 테스트 |
| 배포 직후 | — | `/health`가 **새 커밋 SHA**로 응답할 때까지 확인, 아니면 실패 | — |
| 운영 중 | Uptime 30분 간격 | Uptime `/health`·`/ready` 30분 간격, Workers Logs | DORA 워크플로우 실패 알림 |
| 장애 시 | `incident` 이슈 자동 생성 → 회복 시 자동 종료 (MTTR 측정) | 같음 + `wrangler rollback` | 이전 태그 재실행 |

## 검토한 대안

- **Google Cloud Run에 API를 컨테이너로 배포**: Docker 이미지를 그대로 쓸 수 있지만 결제 계정이 필요하고, 하루 몇 번 호출되는 읽기 API에 비해 설정(서비스 계정, IAM, 리전)이 크다. API가 커지거나 상태를 갖게 되면 다시 검토한다
- **Cloudflare Containers**: 같은 계정에서 컨테이너를 돌릴 수 있지만 유료 플랜이 필요하다
- **대시보드 운영도 Cloudflare Pages로 이전**: 프리뷰와 운영이 한 곳에 모이지만, DORA 배포 기록(github-pages 환경)을 새로 쌓아야 해서 지표 연속성이 끊긴다
- **gh-pages 브랜치에 PR 프리뷰 폴더 배포**: 계정이 필요 없지만 Pages를 Actions 배포에서 브랜치 배포로 바꿔야 하고, 운영 배포 기록과 섞인다

## 결과

- 좋은 점: 플랫폼마다 무료 범위 안에서 운영되고, 모든 배포가 GitHub 환경(github-pages, preview, cloudflare-workers)에 기록된다. 장애가 DORA 지표에 자동으로 반영된다
- 나쁜 점: 플랫폼이 둘(GitHub, Cloudflare)이라 Secret이 2개 늘고, 포크 PR에서는 Secret이 없어 프리뷰가 생기지 않는다
- 후속: Cloudflare Pages 프리뷰는 PR이 닫혀도 남는다. 쌓이면 정리 워크플로우를 추가한다
