// docs/02-contract.md 1절을 그대로 옮긴 파일. 유일한 공유 파일이며 D가 관리합니다.
// 바꾸려면 직접 고치지 말고 팀 채팅에 먼저 알리세요.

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
