# 9주차 — GitHub Packages · Docker · 의존성 보안 자동화

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew#-패키지로-사용하기
```

README의 "패키지로 사용하기"와 "의존성 보안 자동화" 섹션에서 아래 증빙으로 모두 이어집니다.

## 요구사항별 증빙

### 1. npm 패키지를 GitHub Packages에 배포하고 버전 업데이트 (1.0.0 → 1.0.1)

| 항목 | 증빙 |
|---|---|
| 패키지 | [`@hc1ab/runcrew-dora-metrics`](https://github.com/HC1ab/example_RunCrew/pkgs/npm/runcrew-dora-metrics) — CLI(`bin`) + 라이브러리(`exports`) |
| 배포 워크플로우 | [`publish-package.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/publish-package.yml) — 버전 태그 push 또는 수동 실행, 태그·버전 불일치 시 실패 |
| 1.0.0 배포 | 수동 실행 [48007614042](https://github.com/HC1ab/example_RunCrew/actions/runs/48007614042) (`+ @hc1ab/runcrew-dora-metrics@1.0.0`) |
| 1.0.1 배포 | [PR #63](https://github.com/HC1ab/example_RunCrew/pull/63) (버그 수정 #29 + `chore(release): 1.0.1`) → 태그 `v1.0.1` → 자동 배포 · [Release v1.0.1](https://github.com/HC1ab/example_RunCrew/releases/tag/v1.0.1) |

### 2. Docker 이미지 자동 빌드/푸시와 로컬 실행 검증

| 항목 | 증빙 |
|---|---|
| Dockerfile | [`Dockerfile`](https://github.com/HC1ab/example_RunCrew/blob/main/Dockerfile) — node:22-alpine, 비루트 실행, 결과 `/out` |
| 자동 빌드/푸시 | [`docker.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/docker.yml) — 빌드 → **이미지를 실제로 실행하는 스모크 테스트** → GHCR push |
| 이미지 | `ghcr.io/hc1ab/runcrew-dora-metrics` — 태그 `latest`, `sha-*`, `1.0.1`, `1.0` |
| 로컬 실행 검증 | ① 로컬 빌드 이미지 실행 ② GHCR에서 **로그인 없이 pull**한 `latest`·`1.0.1` 실행 → `out/dora.json` 생성 ([PR #58](https://github.com/HC1ab/example_RunCrew/pull/58) 본문) |

```bash
docker run --rm -e REPO=HC1ab/example_RunCrew -e GITHUB_TOKEN=<token> -v "$PWD/out:/out" ghcr.io/hc1ab/runcrew-dora-metrics:1.0.1
```

### 3. Dependabot 정책 + npm audit 보안 스캔 자동화

| 항목 | 증빙 |
|---|---|
| 스케줄 | [`dependabot.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/dependabot.yml) — npm·Actions·Docker, 매주 월 09:00 KST |
| 그룹 | ESLint 그룹(eslint, @eslint/*, globals), Actions 그룹 — 실제 그룹 PR [#62](https://github.com/HC1ab/example_RunCrew/pull/62) |
| 자동 머지 조건 | [`dependabot-auto-merge.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/dependabot-auto-merge.yml) — patch 전부, minor는 개발·간접 의존성·Actions만, major 수동 리뷰 |
| 자동 머지 사례 | [#62](https://github.com/HC1ab/example_RunCrew/pull/62) ESLint 그룹(개발 minor) 자동 머지, [#64](https://github.com/HC1ab/example_RunCrew/pull/64) cross-spawn 보안 수정(간접 minor) 자동 머지 |
| 수동 리뷰 사례 | [#61](https://github.com/HC1ab/example_RunCrew/pull/61) Docker node 22→26 (major) — 안내 댓글, 열려 있음 |
| npm audit → 이슈 | [`security-audit.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/security-audit.yml) + [`audit-report.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/scripts/security/audit-report.mjs) (테스트 5개) |
| 탐지 → 해결 전 과정 | [이슈 #60](https://github.com/HC1ab/example_RunCrew/issues/60): critical 1(cross-spawn)·low 1(minimatch) 탐지 → #62·#64로 해결 → 재스캔 0건 → 자동 종료 |

## 운영 중 발견해서 고친 것 ([PR #65](https://github.com/HC1ab/example_RunCrew/pull/65))

1. **보안 업데이트 자동 머지 규칙이 동작하지 않음**: `ghsa-id`는 Dependabot 알림 API 권한이 필요한데 `GITHUB_TOKEN`에 없어 항상 비어 있었음 → 간접 의존성 minor 규칙으로 대체
2. **자동 머지 후 보안 스캔이 안 돎**: `GITHUB_TOKEN`의 push는 워크플로우를 실행하지 않음 → 스캔을 매일로 변경

## 캡처해 둘 것

1. 패키지 페이지 (1.0.0, 1.0.1 버전 목록)
2. 로컬 터미널의 `docker run` 결과와 `out/dora.json`
3. 이슈 #60의 보고서 표와 마지막 "0건, 닫습니다" 댓글
4. PR #64의 자동 머지 표시 (`auto-merge` 활성화 → merged)

## 주의

- Snyk 대신 `npm audit`을 썼습니다 (과제 문구 "npm audit/Snyk" 중 택일, Snyk는 별도 계정·토큰 필요).
- GitHub Packages의 npm 레지스트리는 공개 패키지라도 설치할 때 `read:packages` 토큰이 필요합니다. 로컬 `npm install` 검증은 하지 않았고, 배포 로그와 패키지 페이지로 확인했습니다.
