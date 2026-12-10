# 주차별 과제 제출 가이드

각 주차 과제를 LMS에 낼 때 **무슨 링크를 내고, 채점자가 어디서 무엇을 확인하면 되는지** 정리한 문서입니다. 모든 링크는 Public 저장소라 로그인 없이 열립니다.

| 주차 | 과제 | 제출 링크 (LMS에 붙여 넣기) | 상태 | 가이드 |
|---|---|---|---|---|
| 1 | Git/GitHub 환경 설정 · 프로젝트 제안서 | https://github.com/HC1ab/example_RunCrew | ✅ | [week01.md](week01.md) |
| 2 | DORA 4대 지표 자동 수집 · 대시보드 | https://github.com/HC1ab/example_RunCrew#-dora-metrics | ✅ | [week02.md](week02.md) |
| 3 | 칸반 GitHub Project · 백로그 | https://github.com/users/HC1ab/projects/1 | ✅ | [week03.md](week03.md) |
| 4 | Feature 브랜치 · PR 리뷰 · 협업 문서 | https://github.com/HC1ab/example_RunCrew/pulls?q=is%3Apr+is%3Amerged | ✅ | [week04.md](week04.md) |
| 5 | Wiki · ADR · 자동화 · Discussions | https://github.com/HC1ab/example_RunCrew/wiki | ✅ | [week05.md](week05.md) |
| 6 | OSS 기본 구조 · 라이선스 분석 · Inner Source | https://github.com/HC1ab/example_RunCrew | ✅ | [week06.md](week06.md) |
| 7 | CI 워크플로우 (Lint/Test/Matrix/Secrets/Build→Test→Deploy) | https://github.com/HC1ab/example_RunCrew/actions/workflows/ci.yml | ✅ | [week07.md](week07.md) |
| 8 | CI 최적화 (Reusable/Composite, 캐싱, 선택적 배포) | https://github.com/HC1ab/example_RunCrew/blob/main/docs/ci-optimization-report.md | ✅ | [week08.md](week08.md) |
| 9 | GitHub Packages · Docker · 의존성 보안 자동화 | https://github.com/HC1ab/example_RunCrew#-패키지로-사용하기 | ✅ | [week09.md](week09.md) |
| 10 | 멀티 플랫폼 배포 자동화 | https://github.com/HC1ab/example_RunCrew#-멀티-플랫폼-배포 | ✅ | [week10.md](week10.md) |
| 11 | Feature Flags · 점진적 배포 | https://github.com/HC1ab/example_RunCrew#-feature-flags--ab-실험--canary | ✅ | [week11.md](week11.md) |
| 12 | Shift-Left 테스트 자동화 | https://github.com/HC1ab/example_RunCrew#-테스트-shift-left | ✅ | [week12.md](week12.md) |
| 13 | Lean Startup 실험 운영 | https://github.com/HC1ab/example_RunCrew/tree/main/experiments/kpi-layout | ✅ | [week13.md](week13.md) |
| 18 (추가) | 과제 5. BML 기반 Lean PRD Skill | https://github.com/HC1ab/runcrew-lean-prd (태그 `v1.0`) | ✅ | [assignment5-lean-prd.md](assignment5-lean-prd.md) |

## 공통 참고

- 대부분의 과제가 **한 저장소(`example_RunCrew`)에 누적**되어 있습니다. 주차별 가이드의 "요구사항별 증빙" 표가 채점 위치를 알려 줍니다.
- 모든 변경은 기능 브랜치 → PR → `CI Result` 통과 → merge commit 흐름으로 들어갔습니다 ([CONTRIBUTING](../../CONTRIBUTING.md)).
- 마감 규칙(오리엔테이션 p.44): 매주 일요일 23:59, 늦은 제출은 하루당 10% 감점(최대 3일).
