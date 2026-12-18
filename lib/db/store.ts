// 저장소 인터페이스. 구현은 두 개:
//  - supabase.ts : SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY가 있으면 사용 (실제 DB)
//  - memory.ts   : 키가 없으면 사용 (서버 메모리, 재시작하면 사라짐. 개발·mock용)
// 화면/라우트는 lib/db/index.ts의 db()만 부릅니다.
import type {
  AlertItem, AlertStatus, AnalyzeResult, CaseCard, ChatTurn, ConversationRecord,
  ConversationStatus, RiskLevel, ServiceOutcome, SummaryDoc,
} from '@/lib/types';

export interface NewAlert {
  conversationId: string;
  riskLevel: RiskLevel;
  reasonKind: AlertItem['reasonKind'];
  evidence: string[];
}

export type AlertPatch = Partial<Pick<AlertItem, 'status' | 'action' | 'resolvedAt' | 'evidence' | 'riskLevel'>>;
export type CaseStatus = CaseCard['status'];
export type Referral = NonNullable<ConversationRecord['referral']>;

export interface Store {
  readonly kind: 'supabase' | 'memory';

  redeemInvite(code: string): Promise<{ elderId: string; displayName: string } | null>;

  createConversation(elderId: string, consents: ConversationRecord['consents']): Promise<ConversationRecord>;
  getConversation(id: string): Promise<ConversationRecord | null>;
  listConversations(elderId: string): Promise<ConversationRecord[]>;
  /** 턴을 순서대로 추가하고 clarifyCount를 갱신 */
  addTurns(id: string, turns: ChatTurn[], clarifyCount: number): Promise<void>;
  /** 분석 결과 저장 + ended_at 기록 + 상태 analyzed */
  saveAnalysis(id: string, analysis: AnalyzeResult): Promise<void>;
  saveOutcomes(id: string, outcomes: ServiceOutcome[]): Promise<void>;
  setStatus(id: string, status: ConversationStatus): Promise<void>;

  listAlerts(filter: { status?: AlertStatus; conversationId?: string }): Promise<AlertItem[]>;
  getAlert(id: string): Promise<AlertItem | null>;
  createAlert(alert: NewAlert): Promise<AlertItem>;
  updateAlert(id: string, patch: AlertPatch): Promise<AlertItem>;
  /** expires_at이 지난 경보(근거 발화 포함)를 삭제하고 삭제 건수를 반환 */
  purgeExpiredAlerts(): Promise<number>;

  saveReferral(conversationId: string, agency: string, summary: SummaryDoc): Promise<Referral>;
  logAction(actorId: string | null, action: string, targetId: string | null): Promise<void>;

  /** 도움자 화면용. 개인정보 없는 CaseCard만 */
  listCases(status: CaseStatus): Promise<CaseCard[]>;
  getCase(conversationId: string): Promise<CaseCard | null>;
  setCaseStatus(conversationId: string, status: Exclude<CaseStatus, 'waiting_match'>, helperId: string | null): Promise<CaseCard | null>;
}

export const EVIDENCE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
