# A 지시서: 대화·분석 엔진

소유 폴더: `lib/engine/**` (라우트는 만들지 않음. 함수와 단독 테스트만)
먼저 읽기: `CLAUDE.md`, `docs/01~03`, 이 파일. 다른 사람 폴더는 읽기만.

## 내가 책임지는 함수 (`lib/engine/index.ts`에서 export)
- `chatTurn(ChatInput): Promise<ChatOutput>`
- `analyzeConversation(AnalyzeInput): Promise<AnalyzeResult>`
- `summarize(SummarizeInput): Promise<SummaryDoc>`
시그니처는 `docs/02-contract.md` 그대로. 서비스 목록은 B의 `listServices()`를 import해서 읽는다 (B가 아직 없으면 `lib/engine/mock-services.ts`로 대체).

## 체크리스트 (위에서부터)
### 0~2시간
- [x] `lib/engine/mock.ts`: 세 함수의 고정 응답 (`docs/04`의 D1~D3 기대 결과). `USE_MOCK=1`이면 mock 반환
- [x] `lib/engine/index.ts`: export 뼈대 (mock/real 전환)

### 2~8시간 — 판정과 대화
- [x] `lib/engine/llm.ts`: OpenRouter 호출 한 곳. 다른 사람이 쓰는 함수는 `callLLM(opts: {system: string; user: string; json?: boolean; model?: string}): Promise<string>` 하나뿐이며 이 시그니처를 **2시간 안에 mock 포함해 먼저 올린다**(B가 주제 카드 생성에 import). 환경변수 `LLM_API_KEY/LLM_BASE_URL/LLM_MODEL`. 실패 시 재시도 1회, 그래도 실패면 호출한 쪽이 처리하도록 예외
- [x] `lib/engine/mask.ts`: 이름·전화번호·주소 패턴 마스킹. LLM에 보내기 전에 항상 통과
- [x] `lib/engine/rules.json` + `rules.ts`: `{block:[],high:[],mid:[]}` 구조. 차단 표현은 자살·자해·응급, 금융 대리, 약 복용 판단, 법률 대리, 미성년자 단독돌봄, 신체접촉 돌봄. 띄어쓰기/줄임말 변형도 포함. `checkRules(text)`: `{ruleHit, level}` (LLM 호출 없음)
- [x] `chatTurn`: ①`checkRules`로 차단이면 `ruleHit:true` + `crisisNotice`(109/119, 다정하고 짧게)를 즉시 반환 ②아니면 가벼운 모델로 답변 생성. 되묻기는 **필요한 정보가 비었을 때만**, `clarifyCount>=2`면 절대 되묻지 않고 공감·경청 답변. 긴 독백에는 되묻지 말고 받아 주는 말을 한다
- [x] `analyzeConversation`: 대화 종료 시 1회. 프롬프트에 `listServices()`의 `label`+`detectHint`만 넣는다. JSON 출력(스키마 검증, 실패 시 1회 재시도). 규칙 결합: 대화 전체에 `checkRules`를 돌려 block이면 최종 block(AI가 못 낮춤), 애매하면 한 단계 위로, mid 이상이면 evidence(실제 어르신 발화 일부) 1개 이상 필수 — evidence가 transcript에 없는 문장이면 버리고 재요청
- [x] `needSummary`는 이름·연락처·주소가 없는 두세 줄

### 8~12시간
- [x] D1~D3이 기대대로 판정되는지 단독 테스트 (`lib/engine/__tests__`)
- [x] `services`가 enabled 서비스에 없는 id를 내면 걸러내는 후처리
- [x] 서비스의 `minRisk`보다 위험도가 높으면 해당 서비스를 빼고 `needsExpert=true`

### 12~16시간
- [x] `summarize`: 운영자가 담당 기관에 보낼 요약·분석 파일(마크다운). 구성: 필요한 도움, 위험도와 이유, 근거 발화(원문), 대화 흐름 요약, 권장 확인 사항. **진단·판단 단정 금지**("우울증입니다" 같은 표현 금지, "확인이 필요해 보임" 수준)
- [x] 되묻기 준수·evidence 검증 단위 테스트

### 16~20시간
- [ ] D의 `eval` 결과를 보고 프롬프트와 `detectHint` 협의 조정 (rules.json의 block은 늘리는 쪽으로만)
- [x] 비용 점검: 한 대화당 LLM 호출 수(턴 수 + 분석 1 + 요약 1)와 토큰을 로그로 남기는 `lib/engine/usage.ts`

## 하지 말 것
- 발화마다 위험 판정용 LLM 호출 (규칙만)
- 라우트 파일 생성, `lib/types.ts` 수정, 다른 폴더 수정
- 진단·치료·법률·금융 판단 문장 생성
