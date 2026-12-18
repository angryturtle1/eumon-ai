# A. 엔진 담당 (요청 정리 · 과제카드 · 위험도 판정 · 2중 가드레일)

## 내 소유 폴더
`lib/engine/**`, `app/api/analyze/**`  (이 밖은 수정 금지)

## 만들 것
어르신의 한 마디(`AnalyzeInput`)를 받아 `AnalyzeResult`를 돌려주는 엔진. **이 프로젝트의 심장**이며 반드시 완성해야 한다.
계약은 `docs/02-contract.md`, 규칙은 `docs/03-risk-rules.md`.

## 파일 구조
```
lib/engine/
  index.ts        analyze(input): Promise<AnalyzeResult>   // 외부에서 쓰는 유일한 진입점
  llm.ts          LLM 호출 한 곳 (모델/키는 환경변수, 교체 쉽게)
  prompt.ts       시스템 프롬프트, JSON 출력 스키마
  rules.json      차단/높음/중간 신호 목록 (설정 파일)
  guardrail.ts    규칙 검사 + 규칙/AI 결합 로직
  mask.ts         이름/연락처/주소 가리기 (LLM 전송 전)
  mock.ts         USE_MOCK=1일 때 고정 응답 (데모 3종 + 차단 1건)
app/api/analyze/route.ts   POST, AnalyzeInput → AnalyzeResult
```

## 체크리스트 (위에서부터)
- [ ] 1. `mock.ts` + `route.ts` 뼈대: `USE_MOCK=1`이면 `docs/04-demo-and-tests.md`의 데모 3종+차단 기대값 반환 (**2시간 안에**, 다른 사람이 바로 쓸 수 있게)
- [ ] 2. `rules.json`: block/high/mid 신호 목록. 차단은 `docs/03-risk-rules.md`의 7개 범주(금융 대리, 약 복용 판단, 법률 대리, 미성년자 단독돌봄, 신체접촉 돌봄, 자살/응급, 폭력·위협)를 포함. 띄어쓰기/줄임말 변형 대응 위해 **공백 제거 + 정규화** 후 검사
- [ ] 3. `guardrail.ts`: `checkRules(text) → {hit, level, matched[]}`. 규칙이 block이면 AI가 낮출 수 없게 결합 함수 `combine(rule, llm, confidence)` 구현 (애매하면 한 단계 위로)
- [ ] 4. `prompt.ts` + `llm.ts`: 어르신 말투(사투리, 짧은 말, 끊긴 말)를 이해하고 **고정 JSON**으로만 출력. JSON 파싱 실패 시 1회 재시도, 그래도 실패하면 안전 쪽(`mid`, 사람 확인)으로 처리
- [ ] 5. `evidence`: 중간 이상이면 **발화 원문의 부분 문자열**을 그대로 담는다. 생성한 문장이 아니라 실제로 말한 부분. 검증 함수 `evidenceInUtterance()`로 확인하고 아니면 발화 전체로 대체
- [ ] 6. 과제카드(육하원칙) 채우기: 모르는 항목은 빈 문자열. 지어내지 않음
- [ ] 7. `reply` 작성: 짧고 쉬운 존댓말, 한 번에 한 가지. 의료/법률/금융 판단 요청은 돌려보냄. `block`이면 `crisisNotice`에 109/112/119 안내
- [ ] 8. `mask.ts`: LLM 전송 전에 이름/전화번호/주소 가림. 응답에는 가린 값을 되돌리지 않아도 됨
- [ ] 9. 발화마다 실시간 규칙 검사용 export `quickRuleCheck(text)` (통화 중 차단 표현이 나오면 C 화면이 즉시 안내할 수 있도록; 동기 함수, LLM 호출 없음)
- [ ] 10. D의 `eval/run.ts` 결과를 보고 규칙/프롬프트 조정. **테스트셋 문장을 규칙에 그대로 베끼지 않기** (일반화되게)

## 완료 기준
- 데모 3종이 기대 판정(중간/중간/높음)으로 나오고, 차단 시연 문장이 차단으로 나온다
- 중간 이상 판정은 항상 근거 발화가 있다
- LLM이 죽거나 JSON이 깨져도 500이 아니라 안전한 기본값으로 응답한다
- `quickRuleCheck`가 LLM 없이 즉시 동작한다

## 다른 담당과의 접점
- **D**가 `/api/requests`에서 `analyze()`를 호출한다. 시그니처 바꾸지 말 것.
- **C**는 `quickRuleCheck`를 클라이언트에서 쓸 수 있다 (서버 전용 import 금지: 순수 함수로, `rules.json`만 읽음).
- **D**의 테스트셋은 내가 보지 않고 쓴 것이다. 미리 열어보지 않는다.
