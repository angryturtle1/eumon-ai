# D 지시서: 운영·인프라·평가

소유 폴더: `app/(operator)/**`, `app/api/conversations/**`, `app/api/alerts/**`, `app/api/helper/**`, `app/api/invite/**`, `components/operator/**`, `supabase/**`, `lib/db/**`, `lib/orchestrator/**`, `eval/**`, `lib/types.ts`
먼저 읽기: `CLAUDE.md`, `docs/01~06`, 이 파일. **내가 늦으면 전원이 막힙니다. 0~2시간 항목이 최우선.**

## 먼저 할 일 (0~2시간)
- [x] 0-1 Next.js(TypeScript, App Router) 프로젝트 생성. 저장소에 이미 문서가 있으니 임시 폴더에 `create-next-app`으로 만든 뒤 **기존 파일을 덮어쓰지 않게** 합친다
- [x] 0-2 `lib/types.ts`: `docs/02-contract.md`의 타입을 **그대로** 복사해 커밋
- [x] 0-3 폴더 뼈대(`docs/` 소유권표대로 빈 폴더 + `.gitkeep`), `.env.example`, `.gitignore` 확인(`.env.local`, `.claude/settings.local.json` 포함)
- [x] 0-4 Vercel 배포 연결(빈 화면이라도 URL이 나오게) — https://eumon-ai.vercel.app (main 자동 배포)
- [x] 0-5 Supabase 프로젝트 + `supabase/schema.sql`(`docs/02` 4번) + 데모 계정 3개(어르신, 도움자, 운영자) + 초대코드 3개 시드
- [ ] 0-6 커밋 후 팀 채팅에 "pull 하세요" 알림

## 체크리스트
### 2~8시간
- [x] `lib/db/`: Supabase 클라이언트, 대화/턴/결과/경보 저장·조회 함수
- [x] `POST /api/invite/redeem`, `POST /api/conversations`(동의 2종이 true일 때만), `POST /api/conversations/:id/turn`(A의 `chatTurn` 호출, 턴 저장, `ruleHit`이면 경보 즉시 생성), `GET` 2개
- [x] `lib/orchestrator/end.ts`: `docs/02`의 오케스트레이션 규칙 6단계를 **그대로** 구현. A/B는 `USE_MOCK=1` mock으로 연결
- [x] 근거 발화 암호화 저장(`EVIDENCE_ENC_KEY`), 30일 만료(`expires_at`) + 만료 삭제 함수
- [x] `eval/cases.jsonl` 초안 20건 (rules.json을 열지 말고 작성. 형식은 `docs/04`)

### 8~12시간
- [x] 운영자 화면 `/operator`: 경보 목록(`GET /api/alerts?status=open`), 상세(근거 발화 하이라이트, 위험도, 이유, 필요 요약), 버튼 3개 **연계 / 오탐 종료 / 지켜보기**
- [x] `PATCH /api/alerts/:id`: `link`이면 A의 `summarize` 호출 → `referrals` 저장 → `referral.deliveredAt`, 대화 상태 `linked`. 모든 조치는 `action_logs`에 기록
- [x] 도움자 API 3개 (`/api/helper/cases` 계열). `CaseCard`에는 개인정보 필드 없음
- [ ] 실제 A/B 연결, D1~D3 통과 (A 연결·D1~D3 mock 통과 완료, B 대기)

### 12~20시간
- [x] 운영자 화면: 연계 시 생성된 요약 파일 미리보기 + 복사/다운로드(마크다운) + 담당 기관명 선택(데모 문자열) → `전달됨` 표시. "109·1577-0199·129는 전화 상담 창구"라는 안내 문구는 화면에 넣지 않고 운영 메모로만 둔다
- [x] 높음 건 대기 시간 표시(내부 기준 2근무일 초과 시 강조)
- [ ] `eval/` 50건 완성, `npm run eval` → `eval/report.md`(`docs/03` 측정 정의대로: 탐지율, 차단 오탐, 서비스 분류 일치율, 위험도 일치율, 근거 인용률, 되묻기 준수, 대화당 호출 비용)
- [ ] 서비스 추가 때마다 `eval/cases.jsonl` 갱신과 `eval/CHANGELOG.md`

### 20~24시간
- [ ] 최종 배포, 환경변수 점검(키 노출 없음), 시연 영상 녹화 준비, 발표 자료에 지표 표 삽입

## 하지 말 것
- `lib/engine/rules.json` 열람 (테스트 작성 중)
- A/B/C 소유 폴더 수정
- 타입을 팀 합의 없이 수정
