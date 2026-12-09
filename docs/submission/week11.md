# 11주차 — Feature Flags 및 점진적 배포

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew#-feature-flags--ab-실험--canary
```

README 섹션에서 플래그 코드, 실험 로그, 롤아웃 설정으로 모두 이어집니다.

## 요구사항별 증빙

### 1. Feature Flag 3개 이상 + 환경 변수 / 대상 사용자 토글

| 항목 | 증빙 |
|---|---|
| 플래그 코드 | [`worker/src/flags.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/worker/src/flags.mjs) — 4개: `history_api`, `dashboard_level_guide`, `maintenance_banner`, `chaos_health_failure` |
| 평가 순서 | 환경 변수 `FLAG_<이름>=on/off` → 대상 사용자 목록 → 사용자 ID 해시 비율 롤아웃 → 기본값 |
| 환경 변수 설정 | [`worker/wrangler.toml`](https://github.com/HC1ab/example_RunCrew/blob/main/worker/wrangler.toml) `[vars]` (`FLAG_HISTORY_API = "on"` 등) |
| 대상 사용자 | `dashboard_level_guide`: `beta-tester`, `hc1ab` + 20% 롤아웃. 대시보드에 `?user=beta-tester`를 붙이면 레벨 기준표가 보임 |
| 적용 위치 | API(`/api/history` 활성화, `/health` 장애 주입), 대시보드(점검 배너, 레벨 기준표) — [`dashboard/index.html`](https://github.com/HC1ab/example_RunCrew/blob/main/dashboard/index.html) |
| 테스트 | [`test/flags.test.mjs`](https://github.com/HC1ab/example_RunCrew/blob/main/test/flags.test.mjs) 14개 (우선순위, 롤아웃 비율, 엔드포인트 토글) |

### 2. A/B 테스트 2 variant + 할당 일관성 + 이벤트 추적

| 항목 | 증빙 |
|---|---|
| 실험 | `kpi_layout` — A 기존 KPI 카드, B 레벨 배지 강조 |
| 할당 일관성 | 서버가 `FNV-1a("kpi_layout:" + 사용자 ID) % 2`로 결정 → 저장 없이 항상 같은 결과. 1만 명 기준 50:50 ±2% 테스트 |
| 이벤트 추적 | 대시보드가 `exposure`·`kpi_click`을 `POST /api/events`로 전송 → 서버가 variant를 다시 계산해 Workers Logs에 기록, 불일치는 `clientVariantMismatch` |
| 실험 로그 | [`experiments/kpi-layout/`](https://github.com/HC1ab/example_RunCrew/tree/main/experiments/kpi-layout) — 가상 사용자 200명이 운영 API 호출: 일관성 200/200, A 100 · B 100, 클릭률 36% vs 39% (유의하지 않음, 해석 포함) |

### 3. (선택) Canary 1% → 10% → 50% → 100% + 헬스체크 기반 자동 롤백

| 항목 | 증빙 |
|---|---|
| 롤아웃 설정 | [`canary.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/canary.yml) — Cloudflare Workers 점진 배포 |
| 단계별 헬스체크 | 버전 오버라이드 헤더로 새 버전 `/health` 10회 (응답 버전 ID까지 확인) + 전체 트래픽 `/health` 20회·`/ready` 1회 5xx 없음 |
| 성공 시나리오 | [실행 48428524727](https://github.com/HC1ab/example_RunCrew/actions/runs/48428524727) — 1%·10%·50%·100% 모두 통과. 전체 트래픽 중 새 버전 응답 0/20 → 1/20 → 10/20 → 20/20 |
| 실패 → 자동 롤백 | [실행 48428323212](https://github.com/HC1ab/example_RunCrew/actions/runs/48428323212) — `inject_failure=true`로 새 버전 `/health` 500 → 1% 단계 카나리 검사 0/10 → 이전 버전 100% 롤백, `/health`가 이전 버전 ID로 응답 확인 후 실패 종료 |

```
| 단계 | 카나리 직접 검사 | 전체 트래픽 5xx | 전체 중 새 버전 응답 | 결과 |
| 1%   | 10/10 | 0/21 | 0/20  | ✅ |
| 10%  | 10/10 | 0/21 | 1/20  | ✅ |
| 50%  | 10/10 | 0/21 | 10/20 | ✅ |
| 100% | 10/10 | 0/21 | 20/20 | ✅ |

inject_failure=true
| 1%   | 0/10  | 0/21 | 0/20  | ❌ → 자동 롤백 |
```

## 캡처해 둘 것

1. 대시보드 기본 화면과 `?user=beta-tester` 화면 (레벨 기준표, 맨 아래 "실험 kpi_layout=…" 줄)
2. 브라우저 개발자 도구 Network 탭의 `/api/flags`, `/api/events` 요청
3. Canary 성공 실행과 실패 실행의 Summary 표
4. Cloudflare 대시보드 → Workers → `runcrew-dora-api` → Deployments (점진 배포·롤백 기록), Observability의 `experiment_event` 로그
5. `experiments/kpi-layout/README.md` 결과 표

## 주의

- A/B 실험 로그의 클릭 행동은 가상 데이터입니다 (시뮬레이터가 운영 API는 실제로 호출).
- Canary는 수동 실행입니다. 평소 main 머지 배포(`deploy-worker.yml`)는 즉시 100% 배포입니다.
- 실패 시나리오 실행은 롤백 후 일부러 실패로 끝나므로 Actions 목록에 빨간 X로 보입니다.
