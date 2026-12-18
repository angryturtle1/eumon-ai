# B 지시서: 서비스·데이터

소유 폴더: `lib/services/**`, `data/**`, `app/api/services/**`
먼저 읽기: `CLAUDE.md`, `docs/01~03`, `docs/06-add-service.md`, 이 파일.

## 내가 책임지는 것
- `lib/services/registry.ts`: `ServiceDef[]` (서비스 추가 때 이 파일을 고치는 사람은 B뿐)
- `lib/services/index.ts`: `listServices()`, `handleService(HandleInput)` — `docs/02-contract.md` 시그니처 그대로
- `lib/services/<id>/handler.ts`: 서비스별 핸들러. 지금은 1번 `companion`부터
- `data/`: 공공데이터 정제(Python 허용, 결과는 JSON), 출처는 `data/SOURCES.md`
- `app/api/services/**`: `GET /api/services`, `POST /api/services/handle` (단독 테스트용 얇은 라우트)

## 체크리스트
### 0~2시간
- [ ] `lib/services/registry.ts`: 4개 서비스를 정의하되 `companion`만 `enabled:true` (나머지는 `false`). 각 서비스의 `detectHint`는 `tasks/services/0N-*.md`의 문장을 그대로 사용
- [ ] `lib/services/mock.ts`: `handleService`의 고정 응답 (`docs/04` D1 기대 결과의 말동무 접수 + 주제 카드 3개)
- [ ] `listServices`, `handleService` 뼈대 + 라우트 2개

### 2~8시간 — 1번 서비스: 말동무 (`tasks/services/01-companion.md`)
- [ ] `lib/services/companion/handler.ts`: `status:'waiting_match'`, `mode:'async'`, `elderMessage`는 "접수했어요, 연결되면 알려 드릴게요" 계열. 연결 시간/시점 약속 금지
- [ ] 주제 카드 생성: LLM 1회 호출은 A가 제공하는 `callLLM`(`lib/engine/llm.ts`, 시그니처는 `tasks/A-engine.md`)을 **import해서만** 쓴다(수정 금지, A가 올리기 전에는 mock 문자열로 대체). 입력은 `analysis.needSummary`와 transcript 중 마스킹한 것. 출력 `TopicCard[]` 3~5개: `topic`, `opener`(첫 마디 예시), `avoid`(피할 말). 정치·종교·돈·건강 진단 이야기 유도 금지
- [ ] 폴백: LLM 실패 시 고정 주제 카드(날씨·옛날 이야기·좋아하는 음식 등) 3개

### 8~12시간
- [ ] `data/` 안내 번호/기관 목록: 109, 112, 119, 129, 1577-0199, 1577-1389 등을 **공식 사이트에서 확인**해 `data/hotlines.json`과 `data/SOURCES.md`에 출처·확인일 기록. 확인 못 한 번호는 넣지 않음. 동작구 관련 기관은 확인된 것만
- [ ] A가 안내문에 쓰도록 `lib/services/hotlines.ts`에서 읽는 함수 제공 (A와 시그니처 협의)

### 12~20시간 — 2번 서비스: 공식 복지서비스 안내 (`tasks/services/02-welfare-guide.md`)
- [ ] 공공데이터(복지서비스 목록)에서 확인 가능한 항목으로 작은 정제 데이터셋(`data/welfare_services.json`) — 공공데이터를 못 구하면 직접 확인한 항목만. **지어내지 않음**
- [ ] 검색: 키워드 + 대상/지역 필터 (임베딩 없이 시작)
- [ ] `enabled:true`로 바꾸기 전 `docs/06-add-service.md` 완성 기준 확인
- [ ] 이후 3번 디지털 도움, 4번 병원동행은 시간이 남을 때만, 지시서대로

## 하지 말 것
- 확인되지 않은 서비스·기관·전화번호·주소 작성
- registry에 enabled를 완성 전에 true로 변경
- `lib/engine/**`, `lib/types.ts` 수정
