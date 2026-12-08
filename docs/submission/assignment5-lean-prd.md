# 과제 5 (Week 18 추가) — BML 기반 Lean PRD Skill 구축

## 제출 링크

```
https://github.com/HC1ab/runcrew-lean-prd
```

제출 가이드(FAQ §3)에 따라 **`v1.0` 태그를 찍은 뒤** 저장소 URL과 태그를 함께 제출합니다. 태그 이후 커밋은 채점에 반영되지 않습니다. 마감: 2026-12-12(토) 23:59.

## 요구사항별 증빙

저장소 [README의 "채점 항목별 위치"](https://github.com/HC1ab/runcrew-lean-prd#-채점-항목별-위치) 표에 모든 위치가 있습니다.

| 파트 | 핵심 증빙 |
|---|---|
| A-1 SKILL.md | [SKILL.md](https://github.com/HC1ab/runcrew-lean-prd/blob/main/.claude/skills/lean-prd/SKILL.md) |
| A-2 references 보강 | [team-and-tech-stack-guide.md](https://github.com/HC1ab/runcrew-lean-prd/blob/main/.claude/skills/lean-prd/references/team-and-tech-stack-guide.md) (변경 이력, §2.6) |
| A-3 검증 규칙 | [validate_prd.py](https://github.com/HC1ab/runcrew-lean-prd/blob/main/.claude/skills/lean-prd/scripts/validate_prd.py) `CUSTOM_RULES` + 테스트, [오류를 잡은 로그](https://github.com/HC1ab/runcrew-lean-prd/tree/main/docs/validation-log) |
| A-4 재사용성 | [examples/reusability-test](https://github.com/HC1ab/runcrew-lean-prd/tree/main/examples/reusability-test) |
| B PRD 12개 + 검증 | [docs/prd](https://github.com/HC1ab/runcrew-lean-prd/tree/main/docs/prd), [VALIDATION.txt](https://github.com/HC1ab/runcrew-lean-prd/blob/main/docs/prd/VALIDATION.txt) |
| C BML 사이클 | [experiments/cycle-1](https://github.com/HC1ab/runcrew-lean-prd/tree/main/experiments/cycle-1), [11-bml-log](https://github.com/HC1ab/runcrew-lean-prd/blob/main/docs/prd/11-bml-log.md), [실험 이슈 #4](https://github.com/HC1ab/runcrew-lean-prd/issues/4) |
| D 회고 | [RETROSPECTIVE.md](https://github.com/HC1ab/runcrew-lean-prd/blob/main/RETROSPECTIVE.md) |
| Skill 호출 기록 | [docs/skill-session.md](https://github.com/HC1ab/runcrew-lean-prd/blob/main/docs/skill-session.md) |
| 가점: PR마다 검증 | [validate-prd.yml](https://github.com/HC1ab/runcrew-lean-prd/blob/main/.github/workflows/validate-prd.yml) |

## 🙋 태그 전에 직접 할 것 (점수 영향 큼)

1. **검토 메모 직접 추가** — `docs/prd/11-bml-log.md` 맨 아래 "검토 메모" 표에 **본인이 읽고 판단한 내용 2~3줄**을 추가합니다. 지금 있는 행은 모두 "AI 자체 검토"라고 표시되어 있어서, 사람의 검토 흔적이 없으면 Part B가 **최대 50%** 로 제한될 수 있습니다. 예:

   | 날짜 | 파일 | 무엇을 | 왜 |
   |---|---|---|---|
   | 2026-12-0X | 02 | 첫 10명 채널을 우리 학과 러닝 동아리로 구체화 | 실제로 연락할 수 있는 집단이라서 |
   | 2026-12-0X | 05 | M3 목표 40%가 적절한지 확인, 유지 | 근거는 없지만 첫 사이클 보정 예정이라 유지 |

2. **태그 찍기**

   ```bash
   git -C D:/001_ProjectFiles/runcrew-lean-prd pull
   git -C D:/001_ProjectFiles/runcrew-lean-prd tag -a v1.0 -m "과제 5 최종 제출"
   git -C D:/001_ProjectFiles/runcrew-lean-prd push origin v1.0
   ```

## 알려진 감점 요인

- Part C는 **가상 데이터**라 C-1이 최대 7점입니다 (명시와 생성 근거는 갖춤).
- 재사용성 테스트의 두 번째 아이디어는 첫 실행에서 FAIL 1이 나왔습니다 (가점 "한 번에 통과" 조건과 다름).
