# 02. 계약 (타입 · API · DB)

4명이 동시에 만들기 위한 **유일한 기준**입니다. 여기 적힌 입출력은 바꾸지 않습니다.
바꿔야 하면 팀 채팅에 먼저 알리고 D가 `lib/types.ts`와 이 문서를 같이 고칩니다.

## 1. 타입 (`lib/types.ts`, D가 0~2시간에 그대로 만들어 커밋)

```ts
export type RiskLevel = 'low' | 'mid' | 'high' | 'block';          // 낮음/중간/높음/차단
export type RequestType = 'info' | 'companion' | 'digital' | 'hospital' | 'other';
export type HelperKind = 'companion' | 'digital' | 'escort';

export interface TaskCard {          // 육하원칙 과제카드. 모르면 빈 문자열
  who: string; when: string; where: string;
  what: string; why: string; how: string;
}

export interface ChatTurn { role: 'elder' | 'ai'; text: string }

// ---- A: 엔진 ----
export interface AnalyzeInput {
  utterance: string;                 // STT 텍스트 또는 글 입력
  elderId: string;
  history?: ChatTurn[];
}
export interface AnalyzeResult {
  requestType: RequestType;
  riskLevel: RiskLevel;              // 최종 판정 (규칙+AI 결합 결과)
  ruleHit: boolean;                  // 차단 표현 목록에 걸렸는가
  llmRisk: RiskLevel;                // AI 단독 판정
  evidence: string[];                // 근거 발화. 원문 그대로. mid 이상이면 1개 이상 필수
  reason: string;                    // 판정 이유 한 줄
  taskCard: TaskCard;
  reply: string;                     // 어르신에게 읽어 줄 AI 답변
  crisisNotice?: string;             // block일 때 109/112/119 안내문
}

// ---- B: 데이터·매칭 ----
export interface WelfareService {
  id: string; name: string; provider: string;
  target: string;                    // 대상
  eligibility: string;               // 자격 조건
  contact: string;                   // 문의처
  region: string;                    // 예: 서울 동작구, 전국
  url?: string;
}
export interface Facility {
  id: string; name: string;
  type: 'welfare_center' | 'senior_center' | 'community_center' | 'library' | 'meal_site';
  address: string; lat: number; lng: number;
  phone?: string; openHours?: string;
}
export interface GuideInput { taskCard: TaskCard; requestType: RequestType; riskLevel: RiskLevel }
export interface GuideResult {
  services: WelfareService[];        // 검색된 것만. 지어내지 않음
  facilities: Facility[];            // 연계 기관/급식소/경로당 등
  notice: string;                    // 화면에 붙일 문구: "대상인지 확인해 볼 서비스입니다..."
  fallback?: string;                 // services가 비면 "129와 주민센터" 안내문
}
export interface Helper {
  id: string; name: string; kind: HelperKind;
  verified: boolean; lat: number; lng: number; availableTimes: string[];
}
export interface MatchInput { taskCard: TaskCard; requestType: RequestType; elderLat: number; elderLng: number }
export interface MatchCandidate {
  helper: Helper; place: Facility; distanceM: number; score: number;
  scoreBreakdown: { distance: number; verified: number; publicPlace: number };
}

// ---- D: 운영 ----
export type AlertStatus = 'open' | 'linked' | 'dismissed' | 'watching';
export interface AlertItem {
  id: string; requestId: string;
  riskLevel: 'high' | 'block';
  evidence: string[];                // 근거 발화 (암호화 저장, 최대 30일)
  status: AlertStatus;
  action?: 'link' | 'false_positive' | 'watch';
  createdAt: string; resolvedAt?: string;
}
export interface RequestRecord {
  id: string; elderId: string; createdAt: string;
  analyze: AnalyzeResult;
  guide?: GuideResult;
  matches?: MatchCandidate[];
  status: 'new' | 'answered' | 'pending_review' | 'matched' | 'done' | 'blocked';
  points?: number;                   // 완료 시 도움권 포인트 적립 표시용
}
```

## 2. API (모두 JSON)

| 메서드/경로 | 담당 | 입력 | 출력 | 설명 |
|---|---|---|---|---|
| `POST /api/analyze` | A | `AnalyzeInput` | `AnalyzeResult` | 요청 정리 + 위험도 판정. 다른 API를 부르지 않음 |
| `POST /api/guide` | B | `GuideInput` | `GuideResult` | 복지서비스/기관 검색(RAG). 검색 결과 없으면 `fallback` |
| `POST /api/match` | B | `MatchInput` | `MatchCandidate[]` | 공공장소 + 인증 도움자 점수 후보 (상위 3) |
| `POST /api/requests` | D | `AnalyzeInput` | `RequestRecord` | **오케스트레이터**. analyze → (차단이면 즉시 경보) → guide → (중간이면 match / 높음이면 경보 후 대기) 순서로 호출·저장 |
| `GET /api/requests?elderId=` | D | - | `RequestRecord[]` | 목록 |
| `GET /api/requests/:id` | D | - | `RequestRecord` | 상세 (도움자 과제카드 화면용) |
| `POST /api/requests/:id/complete` | D | - | `RequestRecord` | 완료 기록, 포인트 적립 표시 |
| `GET /api/alerts` | D | `?status=open` | `AlertItem[]` | 운영자 경보 목록 |
| `PATCH /api/alerts/:id` | D | `{action}` | `AlertItem` | 연계/오탐 종료/지켜보기. 처리 기록 남김 |

오류는 항상 `{ "error": "메시지" }` + 알맞은 HTTP 상태. 각 모듈은 실패해도 서버가 죽지 않게 try/catch.

### 오케스트레이션 규칙 (D가 구현)
```
analyze 결과 riskLevel에 따라:
  low   → guide(정보만) → 답변. 매칭 없음
  mid   → guide → match → 도움자 연결 후보 + 공식서비스 안내
  high  → guide(공식서비스 우선) → 경보 생성(status=open) → 요청은 pending_review
          병원동행(hospital)만 운영자가 link 선택 시 인증 동행자 연결 흐름. 그 외 high는 공식기관 연계
  block → 매칭 금지. crisisNotice 안내. 경보 즉시 생성. status=blocked
```

## 3. DB (Supabase, `supabase/schema.sql`은 D가 작성)

```
profiles(id, role: 'elder'|'helper'|'operator', name, lat, lng)
helpers(id, profile_id, kind, verified, lat, lng, available_times jsonb)
requests(id, elder_id, created_at, request_type, risk_level, rule_hit, llm_risk,
         task_card jsonb, reply, status, points)
alerts(id, request_id, risk_level, evidence_enc text, status, action,
       created_at, resolved_at, expires_at)            -- evidence_enc는 암호화, expires_at = 생성 + 30일
matches(id, request_id, helper_id, facility_id, score, started_at, completed_at)
action_logs(id, actor_id, action, target_id, created_at)   -- 운영자 조치 기록
welfare_services(id, name, provider, target, eligibility, contact, region, url, tags text[])
facilities(id, name, type, address, lat, lng, phone, open_hours)
```
- 행 수준 보안: 어르신은 자기 요청만, 도움자는 맡은 요청만, 운영자는 검토 대상만.
- 음성 원본 저장 컬럼 **없음**.
- `welfare_services`, `facilities`는 B가 `data/`에서 만든 JSON을 D가 시드로 넣거나, B가 시드 SQL을 `data/seed.sql`로 제공.

## 4. Mock 규칙 (병렬 개발 핵심)
- `USE_MOCK=1`이면 각 모듈은 자기 `mock.ts`의 고정 응답을 반환.
- A/B는 `lib/<영역>/mock.ts`, C는 화면 개발용으로 `lib/types.ts`만 보고 자체 가짜 `RequestRecord`를 만든다.
- 데모 3종 입력에 대한 mock 응답은 `docs/04-demo-and-tests.md`의 기대 결과를 따른다.
- 실제 모듈이 완성되면 mock을 지우지 말고 환경변수로만 전환.

## 5. 환경변수 (`.env.example`에 이름만)
```
USE_MOCK=1
LLM_API_KEY=
LLM_MODEL=
STT_PROVIDER=browser
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
EVIDENCE_ENC_KEY=
```
