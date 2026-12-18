// Supabase 저장소 (service role로 접근, 서버 전용). 테이블 정의는 supabase/schema.sql.
import type {
  AlertItem, AnalyzeResult, CaseCard, ChatTurn, ConversationRecord, ServiceId, ServiceOutcome,
} from '@/lib/types';
import { getAdminDb } from './client';
import { decryptEvidence, encryptEvidence } from './crypto';
import { EVIDENCE_TTL_MS, type CaseStatus, type Referral, type Store } from './store';

/* eslint-disable @typescript-eslint/no-explicit-any -- DB 행은 아래 매핑 함수에서만 다룸 */
type Row = Record<string, any>;

/** 오류면 throw. 오류가 없으면 select/single 결과는 null이 아님 (insert만 하고 select 안 하면 쓰지 않음) */
function check<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(`DB 오류: ${res.error.message}`);
  return res.data as NonNullable<T>;
}

/** maybeSingle 용: 없으면 null */
function checkMaybe<T>(res: { data: T | null; error: { message: string } | null }): T | null {
  if (res.error) throw new Error(`DB 오류: ${res.error.message}`);
  return res.data;
}

const db = () => getAdminDb();
const now = () => new Date().toISOString();

function toAnalysis(c: Row): AnalyzeResult | undefined {
  if (!c.risk_level) return undefined;
  return {
    services: (c.services ?? []) as ServiceId[],
    needsExpert: c.needs_expert,
    riskLevel: c.risk_level,
    ruleHit: c.rule_hit,
    llmRisk: c.llm_risk ?? c.risk_level,
    evidence: c.evidence_enc && (!c.evidence_expires_at || c.evidence_expires_at > now())
      ? decryptEvidence(c.evidence_enc) : [],
    reason: c.reason ?? '',
    needSummary: c.need_summary ?? '',
  };
}

function toAlert(a: Row): AlertItem {
  return {
    id: a.id,
    conversationId: a.conversation_id,
    riskLevel: a.risk_level,
    reasonKind: a.reason_kind,
    evidence: decryptEvidence(a.evidence_enc),
    status: a.status,
    action: a.action ?? undefined,
    createdAt: a.created_at,
    resolvedAt: a.resolved_at ?? undefined,
  };
}

async function assemble(c: Row): Promise<ConversationRecord> {
  const [turns, outcomes, referrals] = await Promise.all([
    db().from('turns').select('role, text').eq('conversation_id', c.id).order('created_at'),
    db().from('outcomes').select('payload').eq('conversation_id', c.id),
    db().from('referrals').select('*').eq('conversation_id', c.id).order('delivered_at', { ascending: false }).limit(1),
  ]);
  const ref: Row | undefined = check(referrals)[0];
  const analysis = toAnalysis(c);
  return {
    id: c.id,
    elderId: c.elder_id,
    createdAt: c.created_at,
    endedAt: c.ended_at ?? undefined,
    consents: { processing: c.consent_processing, share: c.consent_share },
    transcript: (check(turns) as Row[]).map((t) => ({ role: t.role, text: t.text })),
    clarifyCount: c.clarify_count,
    analysis,
    outcomes: (check(outcomes) as Row[]).map((o) => o.payload as ServiceOutcome),
    status: c.status,
    referral: ref
      ? { agency: ref.agency, deliveredAt: ref.delivered_at,
          summary: { title: ref.summary_title, markdown: ref.summary_markdown, generatedAt: ref.generated_at } }
      : undefined,
  };
}

async function toCases(rows: Row[]): Promise<CaseCard[]> {
  if (rows.length === 0) return [];
  const ids = [...new Set(rows.map((r) => r.conversation_id))];
  const convs: Row[] = check(await db().from('conversations').select('id, need_summary').in('id', ids));
  const summary = new Map(convs.map((c) => [c.id, c.need_summary ?? '']));
  return rows.map((r) => ({
    conversationId: r.conversation_id,
    serviceId: r.service_id,
    needSummary: summary.get(r.conversation_id) ?? '',
    topicCards: (r.payload as ServiceOutcome).topicCards ?? [],
    status: r.status,
  }));
}

async function firstAsyncOutcome(conversationId: string): Promise<Row | null> {
  const rows: Row[] = check(await db().from('outcomes').select('*')
    .eq('conversation_id', conversationId).eq('mode', 'async').limit(1));
  return rows[0] ?? null;
}

export const supabaseStore: Store = {
  kind: 'supabase',

  async redeemInvite(code) {
    const inv: Row | null = checkMaybe(await db().from('invite_codes')
      .select('code, elder_id, profiles(display_name)').eq('code', code.trim().toUpperCase()).maybeSingle());
    if (!inv?.elder_id) return null;
    check(await db().from('invite_codes').update({ used_at: now() }).eq('code', inv.code));
    return { elderId: inv.elder_id, displayName: inv.profiles?.display_name ?? '어르신' };
  },

  async createConversation(elderId, consents) {
    const c: Row = check(await db().from('conversations').insert({
      elder_id: elderId,
      consent_processing: consents.processing,
      consent_share: consents.share,
    }).select('*').single());
    return assemble(c);
  },

  async getConversation(id) {
    const c: Row | null = checkMaybe(await db().from('conversations').select('*').eq('id', id).maybeSingle());
    return c ? assemble(c) : null;
  },

  async listConversations(elderId) {
    const rows: Row[] = check(await db().from('conversations').select('*')
      .eq('elder_id', elderId).order('created_at', { ascending: false }));
    return Promise.all(rows.map(assemble));
  },

  async addTurns(id, turns: ChatTurn[], clarifyCount) {
    // created_at은 clock_timestamp()라 한 번에 넣어도 순서가 유지됨. 확실히 하려고 하나씩 넣음
    for (const t of turns) {
      check(await db().from('turns').insert({ conversation_id: id, role: t.role, text: t.text }));
    }
    check(await db().from('conversations').update({ clarify_count: clarifyCount }).eq('id', id));
  },

  async saveAnalysis(id, a) {
    check(await db().from('conversations').update({
      ended_at: now(), status: 'analyzed',
      risk_level: a.riskLevel, rule_hit: a.ruleHit, llm_risk: a.llmRisk,
      services: a.services, needs_expert: a.needsExpert, need_summary: a.needSummary, reason: a.reason,
      evidence_enc: a.evidence.length ? encryptEvidence(a.evidence) : null,
      evidence_expires_at: a.evidence.length ? new Date(Date.now() + EVIDENCE_TTL_MS).toISOString() : null,
    }).eq('id', id));
  },

  async saveOutcomes(id, outcomes) {
    if (outcomes.length === 0) return;
    check(await db().from('outcomes').insert(outcomes.map((o) => ({
      conversation_id: id, service_id: o.serviceId, mode: o.mode, status: o.status, payload: o,
    }))));
  },

  async setStatus(id, status) {
    check(await db().from('conversations').update({ status }).eq('id', id));
  },

  async listAlerts({ status, conversationId }) {
    let q = db().from('alerts').select('*').gt('expires_at', now()).order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    if (conversationId) q = q.eq('conversation_id', conversationId);
    return (check(await q) as Row[]).map(toAlert);
  },

  async getAlert(id) {
    const a: Row | null = checkMaybe(await db().from('alerts').select('*').eq('id', id).gt('expires_at', now()).maybeSingle());
    return a ? toAlert(a) : null;
  },

  async createAlert({ conversationId, riskLevel, reasonKind, evidence }) {
    const a: Row = check(await db().from('alerts').insert({
      conversation_id: conversationId, risk_level: riskLevel, reason_kind: reasonKind,
      evidence_enc: encryptEvidence(evidence),
    }).select('*').single());
    return toAlert(a);
  },

  async updateAlert(id, patch) {
    const row: Row = {};
    if (patch.status) row.status = patch.status;
    if (patch.action) row.action = patch.action;
    if (patch.resolvedAt) row.resolved_at = patch.resolvedAt;
    if (patch.riskLevel) row.risk_level = patch.riskLevel;
    if (patch.evidence) row.evidence_enc = encryptEvidence(patch.evidence);
    const a: Row = check(await db().from('alerts').update(row).eq('id', id).select('*').single());
    return toAlert(a);
  },

  async purgeExpiredAlerts() {
    const n = check(await db().rpc('purge_expired_alerts'));
    return Number(n ?? 0);
  },

  async saveReferral(conversationId, agency, summary) {
    const r: Row = check(await db().from('referrals').insert({
      conversation_id: conversationId, agency,
      summary_title: summary.title, summary_markdown: summary.markdown, generated_at: summary.generatedAt,
    }).select('*').single());
    const referral: Referral = { agency: r.agency, deliveredAt: r.delivered_at, summary };
    return referral;
  },

  async logAction(actorId, action, targetId) {
    check(await db().from('action_logs').insert({ actor_id: actorId, action, target_id: targetId }));
  },

  async listCases(status: CaseStatus) {
    const rows: Row[] = check(await db().from('outcomes').select('*').eq('mode', 'async').eq('status', status));
    return toCases(rows);
  },

  async getCase(conversationId) {
    const row = await firstAsyncOutcome(conversationId);
    return row ? (await toCases([row]))[0] : null;
  },

  async setCaseStatus(conversationId, status, helperId) {
    const row = await firstAsyncOutcome(conversationId);
    if (!row) return null;
    const patch: Row = { status };
    if (helperId) patch.helper_id = helperId;
    const updated: Row = check(await db().from('outcomes').update(patch).eq('id', row.id).select('*').single());
    return (await toCases([updated]))[0];
  },
};
