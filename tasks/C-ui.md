# C 지시서: 화면

소유 폴더: `app/(elder)/**`, `app/(helper)/**`, `components/elder/**`, `components/helper/**`, `lib/voice/**`
먼저 읽기: `CLAUDE.md`, `docs/01~03`, 이 파일.
화면은 **D의 API(`docs/02` 3번)만** 호출한다. A/B 함수를 직접 부르지 않는다.

## 원칙
- 어르신 화면: 글자 크게(본문 20px 이상), 버튼 크게, 한 화면에 할 일 하나, 대비 높게. 폰 브라우저 세로 화면 기준
- 말투: 존댓말, 짧게, 재촉하지 않음. 연결 시간을 약속하지 않음 ("접수했어요, 연결되면 알려 드릴게요")
- 요약·분석 결과는 어르신에게 보여 주지 않는다
- 음성 원본은 서버로 보내지 않는다. 브라우저에서 글로 바꾼 텍스트만 보낸다

## 체크리스트
### 0~2시간
- [x] 라우트 뼈대: `/elder/join` (초대코드 입력), `/elder` (대화), `/helper`·`/helper/[id]` (접수 목록·상세). Next.js App Router (`frontend/` Vite 버전은 삭제)
- [x] 자체 mock: `lib/types.ts`를 보고 가짜 `ConversationRecord`, `CaseCard`를 `components/*/mock.ts`에 만든다

### 2~8시간
- [x] 가입 화면: 초대코드 입력 → `POST /api/invite/redeem`
- [x] 동의 화면: **두 항목 분리**(①음성·민감정보 처리 ②기관 제공), 쉬운 말, 둘 다 체크해야 시작 → `POST /api/conversations`. 매 대화 시작 때 "이 대화는 글로 바꿔 분석하고, 필요할 때 도움을 이어 드릴 수 있어요"를 다시 보여 줌
- [x] 대화 화면(글 입력): 말풍선, 마이크/글 입력 전환, 보내기 → `POST /api/conversations/:id/turn`. 응답 `crisisNotice`가 있으면 대화 위에 **즉시** 109/119 안내 카드(전화 걸기 링크 `tel:`)
- [x] "이야기 마치기" 버튼 → `POST /api/conversations/:id/end` → 결과 화면
- [x] 결과 화면: 서비스 결과의 `elderMessage`와 `notice`, `services`(있으면)를 순서대로. 상태 `waiting_match`면 "접수했어요" 표시. 위험 분석 내용은 보여 주지 않음
- [x] 도움자 화면: `GET /api/helper/cases` 목록 → 상세(필요 요약 + 주제 카드 3~5개) → 수락/완료 버튼. 이름·연락처 필드 없음. '위기 신고' 버튼(109/119 안내와 대응 매뉴얼 문구)

### 8~16시간
- [x] 글 입력으로 D1~D3 흐름 전체 연결 (D의 API 연결, 화면 자체 mock은 `NEXT_PUBLIC_USE_MOCK=1`)
- [x] `lib/voice/stt.ts`: Web Speech API 음성 입력(지원 안 되면 글 입력으로 자동 대체), 말을 멈추면 확정 전에 어르신이 고칠 수 있게 입력창에 먼저 표시
- [x] `lib/voice/tts.ts`: AI 답변 읽어 주기(켜고 끄기)

### 16~20시간
- [x] 큰 글씨/대비/터치 영역 점검, 로딩·오류 문구 (서버가 느려도 "잠시만요" 표시)
- [x] 서비스가 추가되면 결과 화면은 `ServiceOutcome` 필드만으로 그려지는지 확인 (서비스별 화면을 새로 만들지 않음)

## 하지 말 것
- 운영자 화면, API 라우트, DB 접근, 타입 수정
- 어르신에게 위험도·분석 결과·요약 노출
- 음성 파일 업로드/저장
