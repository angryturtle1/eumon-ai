// docs/02-contract.md 1절을 그대로 옮긴 파일. 유일한 공유 파일이며 D가 관리합니다.
// 바꾸려면 직접 고치지 말고 팀 채팅에 먼저 알리세요.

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
