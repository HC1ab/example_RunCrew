# 5주차 — Wiki · ADR · 비동기 자동화 · Discussions

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew/wiki
```

선택 과제까지 함께 보이려면 저장소 링크(`https://github.com/HC1ab/example_RunCrew`)를 내고 아래 표를 참고하게 해도 됩니다.

## 요구사항별 증빙

| 요구사항 | 증빙 |
|---|---|
| **Wiki 3개 이상 문서** | [Getting Started](https://github.com/HC1ab/example_RunCrew/wiki/Getting-Started), [Development Guide](https://github.com/HC1ab/example_RunCrew/wiki/Development-Guide), [Troubleshooting](https://github.com/HC1ab/example_RunCrew/wiki/Troubleshooting) (+ [Home](https://github.com/HC1ab/example_RunCrew/wiki)) |
| **상호 링크** | 각 페이지 본문 링크, 사이드바(`_Sidebar`), 푸터(`_Footer`)로 모든 페이지 연결 |
| (선택) ADR 템플릿과 `docs/adr/` 구조 | [docs/adr/](https://github.com/HC1ab/example_RunCrew/tree/main/docs/adr) — 템플릿 + ADR 6건 |
| (선택) 자동 응답 워크플로우 | [`issue-auto-respond.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/issue-auto-respond.yml) — 예: [#40 자동 댓글](https://github.com/HC1ab/example_RunCrew/issues/40) |
| (선택) SLA 추적 | [`sla-tracker.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/sla-tracker.yml) — 6시간마다, 이슈 48h·PR 리뷰 24h |
| (선택) 주간 요약 | [`weekly-summary.yml`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/workflows/weekly-summary.yml) — 예: [주간 요약 이슈 #42](https://github.com/HC1ab/example_RunCrew/issues/42) |
| (선택) Discussions 카테고리 설계 | [Discussions](https://github.com/HC1ab/example_RunCrew/discussions) — RFC 카테고리 추가, [운영 안내 #47](https://github.com/HC1ab/example_RunCrew/discussions/47) |
| (선택) RFC 형식 토론 1건 이상 | [RFC #48 DORA 도구 Reusable Workflow 제공](https://github.com/HC1ab/example_RunCrew/discussions/48) |

## 캡처해 둘 것

1. Wiki 사이드바가 보이는 페이지 화면
2. Discussions 카테고리 목록 (RFC 포함)
3. 주간 요약 이슈 화면

## 주의

- RFC #48은 의견 수렴 마감(2026-11-17) 후 결론을 정리하고 ADR-0007로 기록할 계획이었으나 아직 결론 댓글이 없습니다. 제출 전에 결론 댓글 한 줄을 남기면 "운영"까지 보여 줄 수 있습니다.
- 주간 요약 #39는 권한 버그로 PR 수가 0으로 나와 닫고(#40 → #41 수정) #42로 다시 만들었습니다.
