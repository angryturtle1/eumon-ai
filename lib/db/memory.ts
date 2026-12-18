// 서버 메모리 저장소. Supabase 키가 없을 때 쓰는 개발·mock용입니다. 서버를 재시작하면 사라집니다.
// 근거 발화는 여기서도 암호화해 두어 실제 DB와 같은 경로를 탑니다.
import { randomUUID } from 'node:crypto';
import type { AlertItem, CaseCard, ConversationRecord, ServiceOutcome } from '@/lib/types';
import { decryptEvidence, encryptEvidence } from './crypto';
import { EVIDENCE_TTL_MS, type CaseStatus, type Referral, type Store } from './store';

interface AlertRow extends Omit<AlertItem, 'evidence'> { evidenceEnc: string; expiresAt: string }
interface OutcomeRow { conversationId: string; outcome: ServiceOutcome; caseStatus: CaseStatus | 'answered'; helperId: string | null }
interface State {
  invites: Map<string, { elderId: string; displayName: string; usedAt?: string }>;
  conversations: Map<string, Omit<ConversationRecord, 'outcomes' | 'referral'>>;
  outcomes: OutcomeRow[];
  alerts: Map<string, AlertRow>;
  referrals: Map<string, Referral>;
  logs: { actorId: string | null; action: string; targetId: string | null; createdAt: string }[];
}

// 가상 어르신 3명 (supabase/demo-accounts.ts와 같은 초대코드)
function seed(): State {
  return {
    invites: new Map([
      ['EUMON-1001', { elderId: '00000000-0000-4000-8000-000000001001', displayName: '(가상) 김복순 어르신' }],
      ['EUMON-1002', { elderId: '00000000-0000-4000-8000-000000001002', displayName: '(가상) 박말순 어르신' }],
      ['EUMON-1003', { elderId: '00000000-0000-4000-8000-000000001003', displayName: '(가상) 최영호 어르신' }],
    ]),
    conversations: new Map(),
    outcomes: [],
    alerts: new Map(),
    referrals: new Map(),
    logs: [],
  };
}

// 개발 서버의 핫 리로드에도 유지되도록 globalThis에 둠
const g = globalThis as unknown as { __eumonMemory?: State };
const s = (g.__eumonMemory ??= seed());

const now = () => new Date().toISOString();
const clone = <T>(v: T): T => structuredClone(v);

function toAlert(row: AlertRow): AlertItem {
  return {
    id: row.id, conversationId: row.conversationId, riskLevel: row.riskLevel, reasonKind: row.reasonKind,
    status: row.status, action: row.action, createdAt: row.createdAt, resolvedAt: row.resolvedAt,
    evidence: decryptEvidence(row.evidenceEnc),
  };
}

function assemble(id: string): ConversationRecord | null {
  const c = s.conversations.get(id);
  if (!c) return null;
  return clone({
    ...c,
    outcomes: s.outcomes.filter((o) => o.conversationId === id).map((o) => o.outcome),
    referral: s.referrals.get(id),
  });
}

function toCase(row: OutcomeRow): CaseCard {
  const c = s.conversations.get(row.conversationId);
  return {
    conversationId: row.conversationId,
    serviceId: row.outcome.serviceId,
    needSummary: c?.analysis?.needSummary ?? '',
    topicCards: clone(row.outcome.topicCards ?? []),
    status: row.caseStatus as CaseStatus,
  };
}

const isLive = (row: AlertRow) => new Date(row.expiresAt).getTime() > Date.now();

export const memoryStore: Store = {
  kind: 'memory',

  async redeemInvite(code) {
    const inv = s.invites.get(code.trim().toUpperCase());
    if (!inv) return null;
    inv.usedAt = now();
    return { elderId: inv.elderId, displayName: inv.displayName };
  },

  async createConversation(elderId, consents) {
    const id = randomUUID();
    s.conversations.set(id, {
      id, elderId, createdAt: now(), consents: { ...consents },
      transcript: [], clarifyCount: 0, status: 'active',
    });
    return assemble(id)!;
  },

  async getConversation(id) {
    return assemble(id);
  },

  async listConversations(elderId) {
    return [...s.conversations.values()]
      .filter((c) => c.elderId === elderId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => assemble(c.id)!);
  },

  async addTurns(id, turns, clarifyCount) {
    const c = s.conversations.get(id);
    if (!c) throw new Error('대화를 찾을 수 없습니다.');
    c.transcript.push(...clone(turns));
    c.clarifyCount = clarifyCount;
  },

  async saveAnalysis(id, analysis) {
    const c = s.conversations.get(id);
    if (!c) throw new Error('대화를 찾을 수 없습니다.');
    c.analysis = clone(analysis);
    c.endedAt = now();
    c.status = 'analyzed';
  },

  async saveOutcomes(id, outcomes) {
    for (const o of outcomes) {
      s.outcomes.push({ conversationId: id, outcome: clone(o), caseStatus: o.status, helperId: null });
    }
  },

  async setStatus(id, status) {
    const c = s.conversations.get(id);
    if (!c) throw new Error('대화를 찾을 수 없습니다.');
    c.status = status;
  },

  async listAlerts({ status, conversationId }) {
    return [...s.alerts.values()]
      .filter(isLive)
      .filter((a) => (!status || a.status === status) && (!conversationId || a.conversationId === conversationId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toAlert);
  },

  async getAlert(id) {
    const row = s.alerts.get(id);
    return row && isLive(row) ? toAlert(row) : null;
  },

  async createAlert({ conversationId, riskLevel, reasonKind, evidence }) {
    const created = new Date();
    const row: AlertRow = {
      id: randomUUID(), conversationId, riskLevel, reasonKind, status: 'open',
      evidenceEnc: encryptEvidence(evidence),
      createdAt: created.toISOString(),
      expiresAt: new Date(created.getTime() + EVIDENCE_TTL_MS).toISOString(),
    };
    s.alerts.set(row.id, row);
    return toAlert(row);
  },

  async updateAlert(id, patch) {
    const row = s.alerts.get(id);
    if (!row) throw new Error('경보를 찾을 수 없습니다.');
    const { evidence, ...rest } = patch;
    Object.assign(row, rest);
    if (evidence) row.evidenceEnc = encryptEvidence(evidence);
    return toAlert(row);
  },

  async purgeExpiredAlerts() {
    let n = 0;
    for (const [id, row] of s.alerts) if (!isLive(row)) { s.alerts.delete(id); n++; }
    return n;
  },

  async saveReferral(conversationId, agency, summary) {
    const referral: Referral = { agency, deliveredAt: now(), summary: clone(summary) };
    s.referrals.set(conversationId, referral);
    return clone(referral);
  },

  async logAction(actorId, action, targetId) {
    s.logs.push({ actorId, action, targetId, createdAt: now() });
  },

  async listCases(status) {
    return s.outcomes.filter((o) => o.outcome.mode === 'async' && o.caseStatus === status).map(toCase);
  },

  async getCase(conversationId) {
    const row = s.outcomes.find((o) => o.conversationId === conversationId && o.outcome.mode === 'async');
    return row ? toCase(row) : null;
  },

  async setCaseStatus(conversationId, status, helperId) {
    const row = s.outcomes.find((o) => o.conversationId === conversationId && o.outcome.mode === 'async');
    if (!row) return null;
    row.caseStatus = status;
    if (helperId) row.helperId = helperId;
    return toCase(row);
  },
};
