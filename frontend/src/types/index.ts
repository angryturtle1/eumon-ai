// docs/02-contract.md 1번 타입의 복사본 (화면에서 쓰는 것만).
// 원본은 D가 관리하는 lib/types.ts. 계약이 바뀌면 이 파일을 원본에 맞춰 갱신한다.
export type RiskLevel = 'low' | 'mid' | 'high' | 'block'
export type ServiceId = 'companion' | 'welfare_guide' | 'digital' | 'escort'
export type ServiceMode = 'instant' | 'async'

export interface ChatTurn {
  role: 'elder' | 'ai'
  text: string
}

export interface TopicCard {
  topic: string
  opener: string
  avoid?: string
}

export interface WelfareService {
  id: string
  name: string
  provider: string
  target: string
  eligibility: string
  contact: string
  region: string
  url?: string
}

export interface ServiceOutcome {
  serviceId: ServiceId
  mode: ServiceMode
  elderMessage: string
  status: 'answered' | 'waiting_match'
  topicCards?: TopicCard[]
  services?: WelfareService[]
  notice?: string
  fallback?: string
}

export type ConversationStatus =
  | 'active'
  | 'analyzed'
  | 'waiting_match'
  | 'pending_review'
  | 'matched'
  | 'linked'
  | 'done'
  | 'blocked'

// 어르신 화면은 analysis/referral을 쓰지 않는다 (위험도·분석 결과 비노출).
export interface ConversationRecord {
  id: string
  elderId: string
  createdAt: string
  endedAt?: string
  consents: { processing: boolean; share: boolean }
  transcript: ChatTurn[]
  clarifyCount: number
  outcomes: ServiceOutcome[]
  status: ConversationStatus
}

export interface CaseCard {
  conversationId: string
  serviceId: ServiceId
  needSummary: string
  topicCards: TopicCard[]
  status: 'waiting_match' | 'matched' | 'done'
}

export interface TurnResponse {
  reply: string
  isClarify: boolean
  crisisNotice?: string
}
