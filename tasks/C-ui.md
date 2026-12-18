# C. 화면 담당 (어르신 음성 화면 · 도움자 모바일 화면 · 음성 입출력)

## 내 소유 폴더
`app/(elder)/**`, `app/(helper)/**`, `components/elder/**`, `components/helper/**`, `lib/voice/**`  (이 밖은 수정 금지)

## 만들 것
1. **어르신 화면**: 앱 설치나 본인인증 없이 쓰는 **큰 버튼 하나의 웹 통화 화면**
2. **도움자 화면**: 모바일 웹. 요청 과제카드, 만남 장소, 안내할 복지서비스, 위기 신고, 시작/완료
3. **음성 입출력** (`lib/voice`): 브라우저 마이크로 STT, TTS는 있으면 사용. 글 입력은 항상 같이 제공

계약은 `docs/02-contract.md`. 운영자 화면은 D 담당이니 만들지 않는다.

## 파일 구조
```
app/(elder)/elder/page.tsx            어르신 메인 (큰 버튼)
app/(elder)/elder/join/page.tsx       초대코드 입력 (가입 1경로)
app/(helper)/helper/page.tsx          요청 목록
app/(helper)/helper/[id]/page.tsx     과제카드 상세 + 시작/완료 + 위기 신고
components/elder/  TalkButton, ChatBubbles, TextFallback, SmsPreview
components/helper/ TaskCardView, PlaceCard, ServiceList, CrisisButton, ManualModal
lib/voice/
  stt.ts      startListening(onResult, onError) — Web Speech API, 실패 시 throw → UI가 글 입력으로 전환
  tts.ts      speak(text) — 가능하면, 없으면 no-op
  mock.ts     화면 개발용 가짜 RequestRecord (lib/types.ts 타입)
```

## 체크리스트 (위에서부터)
- [ ] 1. 라우트 뼈대 3개(어르신/도움자 목록/도움자 상세) + `lib/voice/mock.ts` (**2시간 안에**). `lib/types.ts`가 아직 없으면 `docs/02-contract.md`의 타입을 임시로 복사해 쓰고, D가 올리면 교체
- [ ] 2. 어르신 메인: 화면 가득한 **큰 버튼 1개**("말씀하세요"). 글자 크게(최소 24px), 대비 높게, 버튼 외 요소 최소화. 상태 표시: 듣는 중 / 생각 중 / 답변
- [ ] 3. 대화 말풍선: 어르신 발화와 AI 답변(`reply`)을 큰 글씨로. 최근 3턴만
- [ ] 4. 글 입력 대체: 마이크가 안 되거나 인식 실패 시 자동으로 입력창 표시 (**항상 같이 제공**). 인식 오류는 "다시 말씀해 주세요" 안내 (중요한 내용은 다시 확인)
- [ ] 5. API 연결: `POST /api/requests` (D) → `RequestRecord`. 응답의 `analyze.reply`를 말풍선/TTS로. `USE_MOCK`이거나 API 실패 시 mock로 대체해도 화면이 죽지 않게
- [ ] 6. 차단 안내: `analyze.riskLevel==='block'`이면 `crisisNotice`를 **가장 크게** 표시 (109/119 전화 연결 링크 `tel:`). 통화 중에도 발화마다 `quickRuleCheck`(A가 제공, 순수 함수)가 가능하면 클라이언트에서 즉시 안내
- [ ] 7. 초대코드 가입: 코드 입력 1회 → 어르신 계정으로 진입 (협력 복지관 초대코드 1경로만. 시연용 고정 코드 허용)
- [ ] 8. 안내 문자 미리보기 (`SmsPreview`): 서비스 안내 내용을 문자처럼 화면에 보여줌 (실제 발송 없음)
- [ ] 9. 도움자 목록/상세: 과제카드(육하원칙 표), 만남 장소(공공장소 이름/주소), 안내할 복지서비스, **위기 신고 버튼 + 대응 매뉴얼 모달**, 시작/완료 버튼 (`POST /api/requests/:id/complete`). 완료하면 "도움권 포인트 +N 적립" 표시
- [ ] 10. 모바일 기준(375px)으로 확인. 도움자 화면은 한 손 조작 가능한 크기
- [ ] 11. TTS 연결 (남는 시간에): `speak(reply)`. 안 되면 건너뜀
- [ ] 12. 다듬기: 로딩/에러 상태, 접근성(대비, 포커스), 시연 때 실수하지 않게 버튼 이름 정리

## 완료 기준
- 마이크 없이도(글 입력만으로) 데모 3종이 끝까지 흐른다
- 마이크가 되면 말한 내용이 `/api/requests`로 가서 답변이 나온다
- 차단 시연에서 109 안내가 화면에서 가장 눈에 띈다
- 도움자 화면에서 과제카드, 장소, 서비스, 위기 신고, 완료가 모두 보인다

## 하지 않는 것
- 앱 설치/본인인증/회원가입 폼, 결제, 지도 대시보드, 복지관 관리 화면
- 어르신 화면에 복잡한 메뉴 (버튼은 하나)
- 비밀번호/인증번호를 AI나 도움자가 대신 입력하게 하는 화면

## 다른 담당과의 접점
- **D**: `/api/requests`가 내 화면의 유일한 데이터 출처. 응답 모양은 `RequestRecord`.
- **A**: `quickRuleCheck` 사용 시 import 경로 `lib/engine/guardrail`만 사용 (서버 전용 코드가 섞이지 않게 A와 확인).
- **B**: 도움자 화면에 쓰는 데이터는 `GuideResult`, `MatchCandidate`. 필드명 그대로.
