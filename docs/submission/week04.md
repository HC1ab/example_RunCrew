# 4주차 — Feature 브랜치 · Conventional Commits · PR 리뷰 · 협업 문서

## 제출 링크

```
https://github.com/HC1ab/example_RunCrew/pulls?q=is%3Apr+is%3Amerged
```

## 요구사항별 증빙

| 요구사항 | 증빙 |
|---|---|
| Feature 브랜치 전략 | 모든 작업을 `feat/`·`fix/`·`docs/`·`ci/`·`refactor/` 브랜치로 진행 후 PR 머지 — [머지된 PR 목록](https://github.com/HC1ab/example_RunCrew/pulls?q=is%3Apr+is%3Amerged) |
| Conventional Commits | [커밋 이력](https://github.com/HC1ab/example_RunCrew/commits/main) — `feat:`, `fix:`, `docs:`, `ci:`, `refactor:`, `test:`, `chore:` |
| **PR 리뷰 3건 이상, `[MUST]`/`[SHOULD]` 태그** | [PR #27](https://github.com/HC1ab/example_RunCrew/pull/27) (MUST 1·SHOULD 2·NITS 1·PRAISE 1), [PR #31](https://github.com/HC1ab/example_RunCrew/pull/31) (MUST 1·SHOULD 2·NITS 1·PRAISE 1), [PR #33](https://github.com/HC1ab/example_RunCrew/pull/33) (SHOULD 2·QUESTION 1·NITS 1·PRAISE 1) |
| 리뷰 반영 흔적 | 각 코멘트에 반영 커밋 해시로 답글, 반영한 스레드는 Resolve. SHOULD 일부는 별도 이슈 [#28](https://github.com/HC1ab/example_RunCrew/issues/28), [#29](https://github.com/HC1ab/example_RunCrew/issues/29)로 분리 |
| (선택) PR 템플릿 | [`.github/pull_request_template.md`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/pull_request_template.md) |
| (선택) CODEOWNERS | [`.github/CODEOWNERS`](https://github.com/HC1ab/example_RunCrew/blob/main/.github/CODEOWNERS) |
| (선택) 브랜치 보호 규칙 | Ruleset `main protection`: 삭제·강제 push 금지, PR 필수, `CI Result` 필수, merge commit만 허용 |
| (선택) CONTRIBUTING | [CONTRIBUTING.md](https://github.com/HC1ab/example_RunCrew/blob/main/CONTRIBUTING.md) — 브랜치 전략, Conventional Commits, PR 절차 |
| (선택) 리뷰 가이드 | [docs/REVIEW_GUIDE.md](https://github.com/HC1ab/example_RunCrew/blob/main/docs/REVIEW_GUIDE.md) — `[MUST]`/`[SHOULD]`/`[NITS]`/`[QUESTION]`/`[PRAISE]` |

## 캡처해 둘 것

1. PR #27의 Files changed 탭 리뷰 코멘트 (`[MUST]`가 보이게)
2. Settings → Rules → Rulesets → `main protection`
3. squash 머지가 거절되는 화면 (선택)

## 주의

- 리뷰는 1인 저장소라 **셀프 리뷰(Comment)** 입니다. 자기 PR은 Approve할 수 없어서 Comment로 남겼습니다. 슬라이드 기준은 "다른 팀원 PR 최소 3개"이므로, 팀원 PR을 리뷰할 기회가 있으면 같은 형식으로 추가하는 것이 안전합니다.
