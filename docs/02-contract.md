# 02. 계약 (타입 · 함수 · API · DB)

4명이 동시에 만들기 위한 **유일한 기준**입니다. 여기 적힌 입출력은 바꾸지 않습니다.
바꿔야 하면 팀 채팅에 먼저 알리고 D가 `lib/types.ts`와 이 문서를 같이 고칩니다.

## 1. 타입 (`lib/types.ts`, D가 0~2시간에 그대로 만들어 커밋)

```ts
export type RiskLevel = 'low' | 'mid' | 'high' | 'block';   // 낮음/중간/높음/차단
export type ServiceId = 'companion' | 'welfare_guide' | 'digital' | 'escort';
export type ServiceMode = 'instant' | 'async';

export interface ChatTurn { role: 'elder' | 'ai'; text: string }

// ---- 서비스 정의 (B가 lib/services/registry.ts에서 관리) ----
export interface ServiceDef {
  id: ServiceId;
  label: string;              // 화면에 보이는 이름 (예: 말동무)
  mode: ServiceMode;          // instant: 바로 답함 / async: 접수 후 대기
  enabled: boolean;           // 완성된 서비스만 true. false면 분석 결과에 나오지 않음
  order: number;              // 붙이는 순서 (1부터)
  detectHint: string;         // 이 서비스가 필요한 대화의 특징. 분석 프롬프트에 그대로 들어감
  minRisk: RiskLevel;         // 이 서비스가 다룰 수 있는 최대 위험도 (예: companion은 'mid')
}

// ---- A: 대화·분석 엔진 ----
export interface ChatInput {
  utterance: string;          // STT 텍스트 또는 글 입력
  history: ChatTurn[];        // 지금까지의 대화
  clarifyCount: number;       // 이번 대화에서 AI가 되물은 횟수
}
export interface ChatOutput {
  reply: string;              // 어르신에게 읽어 줄 AI 말
  isClarify: boolean;         // 이번 reply가 되묻기인가 (clarifyCount가 2면 항상 false)
  ruleHit: boolean;           // 이번 발화가 차단 표현에 걸렸는가
  crisisNotice?: string;      // ruleHit이면 즉시 보여 줄 109/119 안내문
}
export interface AnalyzeInput { transcript: ChatTurn[] }
export interface AnalyzeResult {
  services: ServiceId[];      // enabled인 서비스만. 없으면 빈 배열 (잡담 등)
  needsExpert: boolean;       // 공공 전문기관 연계가 필요해 보이는가
  riskLevel: RiskLevel;       // 최종 판정 (규칙 + AI 결합)
  ruleHit: boolean;           // 차단 표현에 걸렸는가
  llmRisk: RiskLevel;         // AI 단독 판정
  evidence: string[];         // 근거 발화. transcript의 원문 일부. mid 이상이면 1개 이상 필수
  reason: string;             // 판정 이유 한 줄
  needSummary: string;        // 필요한 도움을 두세 줄로 (운영자/도움자 카드용, 이름·연락처 없음)
}
export interface SummarizeInput { transcript: ChatTurn[]; analysis: AnalyzeResult }
export interface SummaryDoc {
  title: string;
  markdown: string;           // 운영자가 담당 기관에 보낼 요약·분석 파일 본문
  generatedAt: string;
}

// ---- B: 서비스 모듈 ----
export interface TopicCard { topic: string; opener: string; avoid?: string }   // 봉사자용 대화 주제 카드
export interface WelfareService {
  id: string; name: string; provider: string; target: string;
  eligibility: string; contact: string; region: string; url?: string;
}
export interface HandleInput {
  serviceId: ServiceId;
  analysis: AnalyzeResult;
  transcript: ChatTurn[];
}
export interface ServiceOutcome {
  serviceId: ServiceId;
  mode: ServiceMode;
  elderMessage: string;       // 어르신 화면에 붙일 말. async면 "접수했어요, 연결되면 알려 드릴게요" 계열
  status: 'answered' | 'waiting_match';   // instant→answered, async→waiting_match
  topicCards?: TopicCard[];   // companion: 3~5개
  services?: WelfareService[];// welfare_guide: 검색된 것만. 지어내지 않음
  notice?: string;            // "대상인지 확인해 볼 서비스입니다..." 같은 안내문
  fallback?: string;          // 검색 결과가 없을 때 129와 주민센터 안내
}

// ---- D: 운영 ----
export type ConversationStatus =
  'active' | 'analyzed' | 'waiting_match' | 'pending_review' | 'matched' | 'linked' | 'done' | 'blocked';
export interface ConversationRecord {
  id: string; elderId: string; createdAt: string; endedAt?: string;
  consents: { processing: boolean; share: boolean };
  transcript: ChatTurn[];     // STT 텍스트만. 음성 원본 없음
  clarifyCount: number;
  analysis?: AnalyzeResult;
  outcomes: ServiceOutcome[];
  status: ConversationStatus;
  referral?: { agency: string; deliveredAt: string; summary: SummaryDoc };  // 운영자가 연계한 경우
}
export type AlertStatus = 'open' | 'linked' | 'dismissed' | 'watching';
export interface AlertItem {
  id: string; conversationId: string;
  riskLevel: RiskLevel;       // high | block | (needsExpert로 만들어진 mid)
  reasonKind: 'risk' | 'expert' | 'crisis';
  evidence: string[];         // 근거 발화 (암호화 저장, 최대 30일)
  status: AlertStatus;
  action?: 'link' | 'false_positive' | 'watch';
  createdAt: string; resolvedAt?: string;
}
export interface CaseCard {    // 도움자 화면에 보이는 건 (개인정보 없음)
  conversationId: string; serviceId: ServiceId;
  needSummary: string; topicCards: TopicCard[];
  status: 'waiting_match' | 'matched' | 'done';
}
```

## 2. 모듈 함수 (오케스트레이터가 import해서 부름)

| 함수 | 담당 | 파일 | 설명 |
|---|---|---|---|
| `chatTurn(ChatInput): Promise<ChatOutput>` | A | `lib/engine/index.ts` | 규칙 검사 + 답변. 되묻기는 부족한 정보만, `clarifyCount`가 2면 되묻지 않음 |
| `analyzeConversation(AnalyzeInput): Promise<AnalyzeResult>` | A | `lib/engine/index.ts` | 대화 종료 시 1회. 서비스 목록은 `listServices()`의 enabled만 사용 |
| `summarize(SummarizeInput): Promise<SummaryDoc>` | A | `lib/engine/index.ts` | 운영자가 연계를 누를 때만 호출 |
| `listServices(): ServiceDef[]` | B | `lib/services/index.ts` | registry에서 enabled인 것만, order순 |
| `handleService(HandleInput): Promise<ServiceOutcome>` | B | `lib/services/index.ts` | `serviceId`로 `lib/services/<id>/`의 핸들러를 호출 |

## 3. API (모두 JSON, C가 쓰는 것은 D의 라우트뿐)

| 메서드/경로 | 담당 | 입력 → 출력 | 설명 |
|---|---|---|---|
| `POST /api/invite/redeem` | D | `{code}` → `{elderId, displayName}` | 데모 초대코드 3개로 가입 |
| `POST /api/conversations` | D | `{elderId, consents}` → `ConversationRecord` | 동의 2종이 모두 true일 때만 시작 |
| `POST /api/conversations/:id/turn` | D | `{utterance}` → `{reply, isClarify, crisisNotice?}` | `chatTurn` 호출, 대화 저장. `ruleHit`이면 경보 즉시 생성 |
| `POST /api/conversations/:id/end` | D | - → `ConversationRecord` | 분석 → 서비스별 `handleService` → 경보 생성 → 상태 갱신 (아래 오케스트레이션) |
| `GET /api/conversations?elderId=` | D | - → `ConversationRecord[]` | 목록 |
| `GET /api/conversations/:id` | D | - → `ConversationRecord` | 상세 |
| `GET /api/helper/cases` | D | - → `CaseCard[]` | `waiting_match` 건 |
| `POST /api/helper/cases/:id/accept` | D | - → `CaseCard` | 도움자 수락 → `matched` |
| `POST /api/helper/cases/:id/complete` | D | - → `CaseCard` | 완료 → `done` |
| `GET /api/alerts?status=open` | D | - → `AlertItem[]` | 운영자 경보 목록 |
| `PATCH /api/alerts/:id` | D | `{action}` → `AlertItem` | `link`이면 `summarize` 호출 → `referral` 저장 → 상태 `linked`. 처리 기록 남김 |
| `GET /api/services`, `POST /api/services/handle` | B | 위 함수와 같음 | 단독 테스트용 (B 소유 `app/api/services/**`) |

> A는 라우트를 만들지 않고 **함수와 단독 테스트**(`lib/engine/__tests__`)만 책임집니다. D가 함수를 import해서 부릅니다.

오류는 항상 `{ "error": "메시지" }` + 알맞은 HTTP 상태. 각 모듈은 실패해도 서버가 죽지 않게 try/catch.

### 오케스트레이션 규칙 (D, `lib/orchestrator/end.ts`)
```
POST /conversations/:id/end
 1. analysis = analyzeConversation({transcript})
 2. riskLevel === 'block' → status='blocked', 서비스 호출 안 함, 경보(reasonKind='crisis') 생성
    (대화 중 ruleHit으로 이미 경보가 있으면 중복 생성하지 않음)
 3. 아니면 analysis.services 각각에 대해 handleService() 호출 → outcomes에 저장
 4. riskLevel === 'high' → 경보(reasonKind='risk') 생성, status='pending_review'
    needsExpert === true → 경보(reasonKind='expert') 생성(이미 있으면 합침), status='pending_review'
 5. 그 외: outcomes 중 async가 있으면 status='waiting_match', 없으면 'done'
 6. services가 비고 needsExpert도 false → status='done' (잡담, 아무것도 접수하지 않음)
```
- 연계(`link`)는 운영자가 누를 때만 일어난다. 그 전에 요약 파일은 만들지 않는다.
- 연계 후 `referral.agency`는 데모에서 문자열(예: "정신건강복지센터")이고 상태는 `전달됨`으로만 표시한다.

## 4. DB (Supabase, `supabase/schema.sql`은 D가 작성)

```
profiles(id, role: 'elder'|'helper'|'operator', display_name)
invite_codes(code, elder_id, used_at)
conversations(id, elder_id, created_at, ended_at, consent_processing, consent_share,
              clarify_count, status, risk_level, rule_hit, llm_risk, services text[], needs_expert,
              need_summary, reason, evidence_enc, evidence_expires_at)   -- 근거 발화 암호화, 30일 뒤 비움
turns(id, conversation_id, role, text, created_at)          -- STT 텍스트만. 음성 컬럼 없음
outcomes(id, conversation_id, service_id, mode, status, payload jsonb)   -- topicCards/services 등
alerts(id, conversation_id, risk_level, reason_kind, evidence_enc text, status, action,
       created_at, resolved_at, expires_at)                  -- evidence_enc 암호화, expires_at = 생성 + 30일
referrals(id, conversation_id, agency, summary_markdown, delivered_at)
action_logs(id, actor_id, action, target_id, created_at)     -- 운영자/도움자 조치 기록
welfare_services(id, name, provider, target, eligibility, contact, region, url, tags text[])
```
- RLS: 어르신은 자기 대화만, 도움자는 `waiting_match`/맡은 건의 CaseCard 필드만, 운영자는 경보 대상만.
- `data/`에서 만든 JSON은 B가 `data/seed.sql`로도 제공, D가 시드로 넣는다.

## 5. Mock 규칙 (병렬 개발 핵심)
- `USE_MOCK=1`이면 각 모듈은 자기 `mock.ts`의 고정 응답을 반환.
- A: `lib/engine/mock.ts`, B: `lib/services/mock.ts`, C: `lib/types.ts`만 보고 자체 가짜 `ConversationRecord`/`CaseCard`.
- 데모 입력에 대한 mock 응답은 `docs/04-demo-and-tests.md`의 기대 결과를 따른다.
- 실제 모듈이 완성되면 mock을 지우지 말고 환경변수로만 전환.

## 6. 환경변수 (`.env.example`에 이름만)
```
USE_MOCK=1
LLM_API_KEY=
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_MODEL=
STT_PROVIDER=browser
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
EVIDENCE_ENC_KEY=
```
