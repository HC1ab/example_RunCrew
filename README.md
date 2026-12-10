# 🏃 RunCrew

> 함께 달리는 러닝 동기부여 앱: GPS 트래킹, 실시간 그룹 러닝, 포인트 보상

![Flutter](https://img.shields.io/badge/Flutter-02569B?logo=flutter&logoColor=white)
![Dart](https://img.shields.io/badge/Dart-0175C2?logo=dart&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?logo=firebase&logoColor=black)
![License](https://img.shields.io/badge/license-MIT-green)

📑 [주차별 제출 가이드](docs/submission/README.md) · 📋 [칸반 보드 (GitHub Project)](https://github.com/users/HC1ab/projects/1) · [마일스톤](https://github.com/HC1ab/example_RunCrew/milestones) · [이슈](https://github.com/HC1ab/example_RunCrew/issues) · [제안서](https://github.com/HC1ab/example_RunCrew/issues/1) · [Wiki](https://github.com/HC1ab/example_RunCrew/wiki) · [Discussions](https://github.com/HC1ab/example_RunCrew/discussions) · [릴리스](https://github.com/HC1ab/example_RunCrew/releases)

## 📌 프로젝트 소개

혼자 달리면 동기가 쉽게 떨어지고, 기존 러닝 앱은 기록 위주라 **함께 달리는 경험**이 부족합니다.
RunCrew는 크루원과 실시간으로 함께 달리고, 달린 만큼 보상을 받아 **꾸준한 러닝 습관**을 만들도록 돕습니다.

## 🎯 문제 정의

- 혼자 하는 러닝은 지속성이 낮음
- 기존 앱(Nike Run Club, Strava 등)은 실시간 그룹 러닝 기능이 제한적
- 꾸준히 달려도 실질적인 보상이 없어 동기 부여가 약함

## ✨ 핵심 기능

| 기능 | 설명 |
|------|------|
| 📍 GPS 러닝 트래킹 | 페이스, 거리, 칼로리 실시간 측정 및 백그라운드 트래킹 |
| 👥 실시간 그룹 러닝 | WebSocket 기반으로 크루원 위치와 페이스 공유 |
| 🎁 포인트 보상 | 러닝 거리에 따른 포인트 적립 및 샵에서 사용 |

## 🛠 기술 스택

| 구분 | 기술 |
|------|------|
| Frontend | Flutter (Dart), Riverpod, Dio |
| Backend | Firebase (Authentication, Cloud Functions) |
| Database | Firebase Realtime Database, Cloud Firestore |
| Deployment | Firebase App Distribution, Google Play 내부 테스트 트랙 |
| CI/CD | GitHub Actions |

## 📊 DORA Metrics

GitHub Actions가 DORA 4대 지표를 자동으로 수집하고, Chart.js 대시보드로 보여줍니다.

👉 **[대시보드 바로가기](https://hc1ab.github.io/example_RunCrew/)** · [원본 데이터 (dora-metrics 브랜치)](https://github.com/HC1ab/example_RunCrew/tree/dora-metrics)

![DORA Dashboard](docs/images/dora-dashboard.png)

| 지표 | 계산 방식 | 데이터 출처 |
|------|-----------|-------------|
| Deployment Frequency | 최근 30일 성공 배포 수 (주당 평균) | GitHub Deployments (`github-pages`) |
| Lead Time for Changes | 커밋 작성 → 해당 커밋이 포함된 배포 성공 (중앙값, 지표 갱신 커밋 제외) | Deployments + Compare API |
| Change Failure Rate | (실패 배포 + `incident` 이슈) / 전체 배포 | Deployments + Issues |
| MTTR | `incident` 이슈 생성 → 닫힘 (평균) | Issues |

## ⚙️ CI/CD

[![CI/CD](https://github.com/HC1ab/example_RunCrew/actions/workflows/ci.yml/badge.svg)](https://github.com/HC1ab/example_RunCrew/actions/workflows/ci.yml)

```
Detect changes ─┬─ code 변경 → Lint → Test (Matrix 9개) ─┐
                └─ site 변경 ────────────────────────────┴→ Build → Deploy → Notify (Discord)
                                                            (main만)   └→ DORA Metrics
문서만 변경 → 위 단계 모두 생략, CI Result만 통과

Test Matrix = Node 20 / 22 / 24 × Ubuntu / Windows / macOS
              − macOS + Node 20 (exclude)  + Ubuntu + Node current (include, experimental)
```

| 구성 요소 | 파일 | 역할 |
|-----------|------|------|
| 메인 파이프라인 | [`ci.yml`](.github/workflows/ci.yml) | 변경 감지 → Lint → Test → Build(`site`·`coverage`·Pages 아티팩트 업로드) → Deploy(Pages 아티팩트 배포) → Notify → CI Result |
| Reusable Workflow | [`reusable-node-test.yml`](.github/workflows/reusable-node-test.yml) | OS·Node 목록을 입력으로 받는 Matrix 테스트 |
| Composite Action | [`setup-node-project`](.github/actions/setup-node-project/action.yml) | Node 설치 + 의존성 캐시 + `npm ci` (캐시 적중 시 설치 생략) |
| DORA 수집 | [`dora-metrics.yml`](.github/workflows/dora-metrics.yml) | main 배포 완료, `incident` 이슈 변경, 매일 00:00 UTC, 수동 실행 시 지표 수집 |
| 이슈 자동 응답 | [`issue-auto-respond.yml`](.github/workflows/issue-auto-respond.yml) | 새 이슈에 안내 댓글, 외부 기여자 이슈에 `status: triage` 라벨 |
| SLA 추적 | [`sla-tracker.yml`](.github/workflows/sla-tracker.yml) | 6시간마다: 첫 응답 48시간 초과 이슈, 리뷰 24시간 초과 PR에 `status: sla-breached` |
| 주간 요약 | [`weekly-summary.yml`](.github/workflows/weekly-summary.yml) | 매주 월요일 09:00(KST): 이슈·PR·incident·SLA·DORA 요약 이슈 생성 (`report` 라벨) |

- **선택적 실행**: 코드(`scripts/`, `test/`, `package*.json`, 워크플로우)가 바뀌면 Lint·Test, 대시보드(`dashboard/`)가 바뀌면 Build·Deploy만 실행합니다. 문서만 바뀐 PR은 테스트를 건너뜁니다.
- **선택적 배포**: main push이면서 빌드가 성공하고 코드나 대시보드가 바뀌었을 때만 배포합니다. 그래서 DORA **Deployment Frequency**는 "실제 변경이 배포된 횟수"만 셉니다.
- **브랜치 보호용 체크**: `CI Result` 하나만 필수 체크로 걸면 됩니다. 일부 job이 skipped여도 실패가 없으면 통과합니다.
- **Secret**: 배포 알림은 `DISCORD_WEBHOOK_URL` Secret으로 주입합니다. Secret이 없으면 알림 단계를 건너뜁니다.
- **최적화 측정 결과**: [CI 최적화 전후 비교 리포트](docs/ci-optimization-report.md)
- 코드: [`scripts/dora/`](scripts/dora/) (지표 계산·수집), [`dashboard/index.html`](dashboard/index.html) (Chart.js 대시보드), [`test/`](test/) (단위 테스트)

## 📦 패키지로 사용하기

DORA 지표 도구는 GitHub Packages에 npm 패키지 **`@hc1ab/runcrew-dora-metrics`** 로 배포됩니다 ([`publish-package.yml`](.github/workflows/publish-package.yml), 버전 태그 push 시 자동 배포).

GitHub Packages의 npm 레지스트리는 공개 패키지도 설치할 때 인증이 필요합니다. `read:packages` 권한이 있는 토큰을 준비하세요.

```bash
# ~/.npmrc
@hc1ab:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=<read:packages 권한 토큰>
```

```bash
# CLI로 실행
REPO=owner/repo GITHUB_TOKEN=<token> npx @hc1ab/runcrew-dora-metrics

# 라이브러리로 사용
npm install @hc1ab/runcrew-dora-metrics
```

```js
import { computeReport, levels } from "@hc1ab/runcrew-dora-metrics";
import { createClient, collectDeployments } from "@hc1ab/runcrew-dora-metrics/github";
```

### Docker 이미지

같은 CLI를 컨테이너로도 배포합니다: **`ghcr.io/hc1ab/runcrew-dora-metrics`** ([`docker.yml`](.github/workflows/docker.yml) — 빌드 후 실제 실행 스모크 테스트를 통과해야 push).

```bash
docker run --rm -e REPO=owner/repo -e GITHUB_TOKEN=<token> -v "$PWD/out:/out" ghcr.io/hc1ab/runcrew-dora-metrics:latest
# → out/dora.json, out/dora-history.json
```

| 태그 | 언제 |
|---|---|
| `latest`, `sha-xxxxxxx` | main에 스크립트·Dockerfile 변경이 머지될 때 |
| `1.0.1`, `1.0` | 버전 태그 `v1.0.1` push 시 |

## 🔒 의존성 보안 자동화

| 구성 | 정책 |
|---|---|
| [Dependabot](.github/dependabot.yml) | npm·GitHub Actions·Docker를 매주 월요일 09:00 (KST) 확인. ESLint 관련 패키지, Actions는 각각 PR 하나로 그룹 |
| [자동 머지](.github/workflows/dependabot-auto-merge.yml) | patch 전부, minor는 개발 의존성·간접 의존성·Actions만 auto-merge. 운영 직접 의존성 minor와 모든 major는 수동 리뷰 댓글. 자동 머지도 필수 체크 `CI Result`를 통과해야 머지됨 |
| [보안 스캔](.github/workflows/security-audit.yml) | `npm audit`를 매일 실행해 `security` 라벨 이슈 하나를 생성·갱신, 0건이면 자동으로 닫음 |
| 저장소 설정 | Dependabot alerts·security updates, auto-merge 허용 |

실제 처리 사례: 취약점 탐지 → [이슈 #60](https://github.com/HC1ab/example_RunCrew/issues/60) → Dependabot 보안 PR [#64](https://github.com/HC1ab/example_RunCrew/pull/64) 자동 머지 → 재스캔 0건 → 이슈 자동 종료

## 🌐 멀티 플랫폼 배포

실행 형태에 맞춰 플랫폼을 나눴습니다. 이유와 Docker 이미지 파이프라인 전략은 [ADR-0007](docs/adr/0007-multi-platform-deployment-strategy.md)에 있습니다.

| 대상 | 플랫폼 | 라이브 URL | 워크플로우 |
|---|---|---|---|
| 대시보드 (운영) | GitHub Pages | https://hc1ab.github.io/example_RunCrew/ | [`ci.yml`](.github/workflows/ci.yml) Deploy |
| 대시보드 (PR 프리뷰) | Cloudflare Pages | `https://pr-<번호>.runcrew-dashboard.pages.dev` (PR 댓글) | [`ci.yml`](.github/workflows/ci.yml) Preview |
| DORA API (서버리스) | Cloudflare Workers | [`cloudflare-workers` 환경](https://github.com/HC1ab/example_RunCrew/deployments/cloudflare-workers) | [`deploy-worker.yml`](.github/workflows/deploy-worker.yml) |
| 수집기 이미지 | GHCR + GitHub Actions | `ghcr.io/hc1ab/runcrew-dora-metrics` | [`docker.yml`](.github/workflows/docker.yml) |

**DORA API** ([`worker/`](worker/src/index.mjs))

| 경로 | 용도 |
|---|---|
| `GET /health` | 살아 있는지 확인. 배포된 커밋 SHA(`version`)를 돌려줌 |
| `GET /ready` | 지표를 읽을 수 있고 48시간 안에 갱신됐으면 200, 아니면 503 |
| `GET /api/metrics` | `dora.json`을 CORS·5분 캐시와 함께 제공 |

**헬스체크와 모니터링**

- 배포 직후: `/health`가 **새 커밋 SHA**로 응답할 때까지 확인하고, 아니면 배포 실패로 처리 (`wrangler rollback`으로 복구)
- 운영 중: [`uptime.yml`](.github/workflows/uptime.yml)이 30분마다 Pages·`/health`·`/ready`를 확인. 실패하면 `incident` 이슈를 열고 Discord로 알림, 회복되면 자동으로 닫음 → DORA MTTR에 반영
- 로그: Workers Logs(Observability) 활성화. 원본 오류·지표 지연은 `console.error/warn`으로 남김
- 필요한 Secret: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (없으면 프리뷰·Worker 배포 단계를 건너뜀)

## 🚩 Feature Flags · A/B 실험 · Canary

플래그와 실험은 DORA API([`worker/src/flags.mjs`](worker/src/flags.mjs))가 평가하고, 대시보드는 `GET /api/flags?user=<id>` 결과대로 화면을 바꿉니다.

**평가 순서**: 환경 변수 `FLAG_<이름>=on|off` (전체 강제, [`wrangler.toml`](worker/wrangler.toml) `[vars]`) → 대상 사용자 목록 → 비율 롤아웃(사용자 ID 해시) → 기본값

| 플래그 | 대상 | 제어 방식 | 현재 설정 |
|---|---|---|---|
| `history_api` | API `GET /api/history` | 환경 변수 | `on` |
| `dashboard_level_guide` | 대시보드 DORA 레벨 기준표 (베타) | 대상 사용자(`beta-tester`, `hc1ab`) + 20% 롤아웃 | 규칙대로 |
| `maintenance_banner` | 대시보드 점검 배너 | 환경 변수 (운영 토글) | `off` |
| `chaos_health_failure` | `/health`가 500 반환 | 환경 변수 (Canary 롤백 검증 전용) | `off` |

**A/B 실험 `kpi_layout`**: A는 기존 KPI 카드, B는 레벨 배지를 값 위에 크게 표시합니다. 가설은 "B에서 KPI 카드 클릭이 늘어난다"입니다.
- 할당: `hash("kpi_layout:" + 사용자 ID) % 2`라서 같은 사용자는 기기·세션이 달라도 같은 variant를 받고, 저장소가 필요 없습니다. 플래그 롤아웃과는 salt가 달라 서로 독립적입니다
- 사용자 ID: 브라우저별 익명 ID(`localStorage`). `?user=beta-tester`처럼 지정해 대상 사용자 동작을 볼 수 있습니다
- 이벤트: `exposure`(카드 표시), `kpi_click`(카드 클릭) → `POST /api/events`. 서버가 variant를 다시 계산해 기록하고, 클라이언트 값과 다르면 `clientVariantMismatch`로 남깁니다. 기록은 Workers Logs에 JSON으로 쌓입니다
- 실험 로그: [`experiments/kpi-layout/`](experiments/kpi-layout/) ([`simulate.mjs`](scripts/experiment/simulate.mjs)로 가상 사용자가 운영 API를 호출한 결과)

**Canary** ([`canary.yml`](.github/workflows/canary.yml), 수동 실행): Workers 점진 배포로 1% → 10% → 50% → 100%. 단계마다 버전 오버라이드 헤더로 새 버전을 직접 검사하고, 전체 트래픽의 5xx도 확인합니다. 하나라도 실패하면 이전 버전 100%로 자동 롤백합니다. `inject_failure`를 켜면 새 버전에 `chaos_health_failure`가 켜져 롤백 경로를 검증할 수 있습니다.

## 🧪 테스트 (Shift-Left)

```bash
npm test               # 단위·통합 테스트 (node:test)
npm run test:coverage  # 커버리지 측정, line·branch·function 80% 미만이면 실패
npm run test:e2e       # Playwright E2E (처음 한 번: npx playwright install chromium)
```

| 단계 | 내용 | 어디서 |
|---|---|---|
| 단위 테스트 | [`test/`](test/) — 지표 계산, GitHub 수집, CLI, 보안 리포트, Worker, Feature Flag, 실험 통계 | CI `Test` (Node 20·22·24 × 3 OS) |
| 커버리지 | `scripts/**`, `worker/**` 전체. 라인 98.8% · 브랜치 96.2% · 함수 98.8% (기준 80%) | CI `Build` (미달 시 실패, `coverage` 아티팩트) |
| 특성화 테스트 | 테스트 없던 수집 CLI를 실제 프로세스로 실행해 현재 동작 고정 → 리팩토링 안전망 ([`dora-cli.test.mjs`](test/dora-cli.test.mjs)) | CI `Test` |
| E2E | 대시보드 사용자 시나리오 ([`e2e/`](e2e/)), 실패 시 스크린샷·트레이스 아티팩트 | [`e2e.yml`](.github/workflows/e2e.yml) |

TDD로 만든 [`scripts/experiment/stats.mjs`](scripts/experiment/stats.mjs)(A/B 실험 통계)는 기능마다 `[red]` → `[green]` → `[refactor]` 커밋으로 남아 있습니다 ([12주차 가이드](docs/submission/week12.md#tdd-커밋-기록)).

## 🔬 Lean 실험 (Build → Measure → Learn)

| 단계 | 내용 |
|---|---|
| Build | 사용자 시나리오 S1 "다음에 무엇을 개선할지 바로 알고 싶다" → 지표별 다음 등급까지 남은 거리 → `kpi_layout` B v2 ([시나리오](experiments/kpi-layout/scenarios.md)) |
| Measure | LLM 페르소나 10명 피드백 ([요약](experiments/kpi-layout/feedback.md)) · 2주 A/B ([결과](experiments/kpi-layout/two-week.md), 페르소나 행동 기반 시뮬레이션) · 운영 이벤트는 Workers KV에 집계 (`/api/experiments/kpi_layout/stats`) |
| Learn | 🔄 **Pivot** — 배지 강조는 유지, "Elite까지 N회 더" 처방은 접고 추세(▲▼)로 ([결정](experiments/kpi-layout/decision.md)) |
| 자동화 | `experiment` 라벨 이슈 = 실험 백로그, [Experiment Report](.github/workflows/experiment-report.yml)가 매주 월요일 리포트 이슈 생성 |

전체 기록: [`experiments/kpi-layout/`](experiments/kpi-layout/)

## 📂 프로젝트 구조

```
lib/
├── core/            # 네트워크, 스토리지, 상수, 유틸
├── common/widgets/  # 공통 위젯
└── features/
    ├── auth/        # 로그인/회원가입
    ├── running/     # GPS 러닝 트래킹
    ├── group_run/   # 실시간 그룹 러닝
    ├── point/       # 포인트 적립
    └── shop/        # 포인트 샵
```

## 🗓 마일스톤 (16주)

| 기간 | 단계 | 주요 작업 |
|------|------|-----------|
| W1–4 | 기획, 설계, 초기 세팅 | 제안서, PRD, 와이어프레임, Git/GitHub 환경, 프로젝트 구조 설계 |
| W5–8 | 핵심 기능 구현, MVP | 로그인, GPS 러닝 트래킹, 기록 저장/조회, 🚩 W8 중간 발표 |
| W9–12 | 고도화, 추가 기능, 테스트 | 크루 생성/참여, 실시간 위치·페이스 공유, 포인트 적립, 테스트 코드 작성 |
| W13–16 | 최적화, 문서화, 최종 발표 | 포인트 샵, 성능 개선, 배포, README·ADR 문서화, 🏁 W16 최종 발표 |

> 📋 상세 제안서: [#1 프로젝트 제안서](https://github.com/HC1ab/example_RunCrew/issues/1)

## 🚀 시작하기

```bash
git clone https://github.com/HC1ab/example_RunCrew
cd example_RunCrew
flutter pub get
flutter run
```

## 👤 팀원

| 이름 | 역할 | GitHub |
|------|------|--------|
| 황세인 | 디자인 / 개발 | [@HC1ab](https://github.com/HC1ab) |

## 🤝 기여하기

이슈와 PR은 언제나 환영합니다. 시작하기 전에 아래 문서를 읽어 주세요.

- [기여 가이드 (CONTRIBUTING)](CONTRIBUTING.md): 브랜치 전략, Conventional Commits, PR 절차
- [코드 리뷰 가이드](docs/REVIEW_GUIDE.md): `[MUST]` / `[SHOULD]` / `[NITS]` 피드백 태그
- [행동 강령 (CODE_OF_CONDUCT)](CODE_OF_CONDUCT.md)
- [기술 결정 기록 (ADR)](docs/adr/README.md): 주요 설계 결정과 그 이유
- [라이선스 비교 분석](docs/oss/license-analysis.md) · [Inner Source 도입 로드맵](docs/oss/inner-source-roadmap.md)

## 📄 License

[MIT License](LICENSE)
