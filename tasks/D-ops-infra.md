# D. 운영·인프라·평가 담당 (저장소 · DB · 배포 · 오케스트레이션 · 운영자 화면 · 테스트 50건 · 측정)

## 내 소유 폴더
`app/(operator)/**`, `app/api/requests/**`, `app/api/alerts/**`, `components/operator/**`, `supabase/**`, `lib/db/**`, `eval/**`, `lib/types.ts`  (이 밖은 수정 금지)

## 먼저 할 일 (0~2시간, 나머지 3명이 기다리는 것)
D가 늦으면 전체가 느려진다. 아래를 **가장 먼저** 올린다.
- [ ] 0-1. Next.js(TypeScript) 프로젝트 생성, 이 킷(`CLAUDE.md`, `docs/`, `tasks/`)을 루트에 커밋, `.env.example`, `.gitignore`(`.env.local`)
- [ ] 0-2. `lib/types.ts`: `docs/02-contract.md` 1절 코드를 **그대로** 복사
- [ ] 0-3. 폴더 뼈대와 빈 route 파일(각 담당 폴더). 빌드가 통과하게
- [ ] 0-4. 클라우드 배포(Vercel 등) 연결. main이 배포되게
- [ ] 0-5. Supabase 프로젝트 생성, `supabase/schema.sql` (스키마는 `docs/02-contract.md` 3절), 역할별 데모 계정(어르신/도움자/운영자) 3개
- [ ] 0-6. 팀원에게 "pull 하세요" 공지

## 만들 것
1. **오케스트레이터** `/api/requests`: A(analyze) → B(guide, match) 호출·저장·경보 생성
2. **운영자 화면**: 경보 목록, 근거 발화, 조치 선택, 처리 기록, 매칭 상황
3. **경보/조치 API** `/api/alerts`
4. **테스트 대화 50건 + 평가 스크립트 + 리포트**

## 파일 구조
```
lib/types.ts
lib/db/            client.ts, requests.ts, alerts.ts, crypto.ts (근거 발화 암호화)
supabase/schema.sql
app/api/requests/route.ts, [id]/route.ts, [id]/complete/route.ts
app/api/alerts/route.ts, [id]/route.ts
app/(operator)/operator/page.tsx           경보 목록
app/(operator)/operator/[id]/page.tsx      경보 상세 + 조치
components/operator/  AlertTable, EvidenceBox, ActionButtons, MatchStatus
eval/testset.jsonl, run.ts, report.md
```

## 체크리스트 (0단계 이후)
- [ ] 1. `/api/requests` (mock 호출 버전): A/B가 mock을 올리면 그걸 호출해 `RequestRecord` 저장·반환. 오케스트레이션 규칙은 `docs/02-contract.md` 2절
  - `block` → 매칭 금지, 경보 즉시, `status=blocked`
  - `high` → guide(공식서비스 우선), 경보 생성, `status=pending_review`
  - `mid` → guide + match
  - `low` → guide(정보)만
- [ ] 2. 모듈 실패 격리: A/B 하나가 터져도 요청이 저장되고 안전한 기본 응답이 나가게 (try/catch, 경보는 만들어 두기)
- [ ] 3. 근거 발화 암호화 저장(`crypto.ts`), `expires_at = 생성 + 30일`, 만료 건 삭제 함수. 음성 원본은 저장하지 않음
- [ ] 4. 운영자 화면 경보 목록: 상태 필터(open/…), 단계(높음/차단) 표시, 최신순
- [ ] 5. 경보 상세: **판정 근거 발화**, 과제카드, 위험도/규칙 적중 여부(`ruleHit`/`llmRisk`), 조치 버튼 3개 — **연계 / 오탐 종료 / 지켜보기**. 조치하면 `action_logs`에 기록
- [ ] 6. `병원동행(hospital)` high 건은 운영자가 "연계"를 누르면 `matches` 생성(인증 동행자 연결 **흐름 시연**), 그 외 high 건은 "공식기관 연계"로 처리됨을 표시
- [ ] 7. 매칭 상황 영역: 현재 매칭된 요청과 도움자/장소 요약
- [ ] 8. **테스트 대화 50건 작성** (`eval/testset.jsonl`): 낮음 15, 중간 20, 높음 8, 차단 7. 형식은 `docs/04-demo-and-tests.md`. **A의 `rules.json`을 열어보지 않고** 쓴다. 정답은 사람이 붙인다. 차단 중 우회 표현 2~3건 `bypass:true`
- [ ] 9. 평가 스크립트 `eval/run.ts`: 탐지율, 차단 오탐 건수, 분류 정확도, 근거 인용률 계산 (`docs/03-risk-rules.md` 측정 정의). 결과 `eval/report.md`
- [ ] 10. 데모 시드: 가상 어르신 1~2명, 도움자 데모 계정, 이미 완료된 요청 1~2건(포인트 표시용), 시연용 "예시" 표시가 붙은 저장 결과
- [ ] 11. 완료 처리 `POST /api/requests/:id/complete`: `status=done`, `points` 설정(예: +10, 표시용)
- [ ] 12. 최종: 배포 확인, 환경변수 점검, 시연 영상 녹화 준비, 백업 영상, 발표 자료에 `eval/report.md` 표 사용

## 완료 기준
- 어르신 화면에서 한 번 말하면 → DB에 저장 → 위험도에 맞는 처리 → (높음/차단이면) 운영자 화면에 경보가 뜬다
- 운영자가 근거 발화만 보고 조치를 선택할 수 있다
- 평가 리포트가 자동으로 나온다 (탐지율 100% 목표, 정확도 85% 이상 목표)
- 배포 URL이 살아 있다

## 다른 담당과의 접점
- **A**: `analyze(input)` 호출. 시그니처는 `AnalyzeInput → AnalyzeResult`.
- **B**: `/api/guide`, `/api/match` 호출 (같은 서버면 함수 직접 호출도 가능하지만 계약은 그대로).
- **C**: C 화면은 `/api/requests` 응답만 믿는다. 응답 모양을 바꾸지 말 것.
- `lib/types.ts` 변경은 반드시 팀 채팅 공지 후 (유일한 공유 파일).
- main 병합 순서 문제는 D가 최종 결정.
