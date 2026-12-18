// POST /api/conversations/:id/end 의 본체. docs/02-contract.md "오케스트레이션 규칙" 6단계를 그대로 구현.
import { db, type Store } from '@/lib/db';
import type { AlertItem, AnalyzeResult, ConversationRecord, ServiceOutcome } from '@/lib/types';
import { analyzeConversation, handleService, runWithConversation } from './deps';
import { HttpError } from './errors';

const RANK = { low: 0, mid: 1, high: 2, block: 3 } as const;

/** 근거 발화가 비어 있으면 안 되는 경보에 대비해, 비었을 때만 마지막 어르신 발화를 씀 (절대 규칙 3) */
function evidenceOf(analysis: AnalyzeResult, conv: ConversationRecord): string[] {
  if (analysis.evidence.length) return analysis.evidence;
  const last = [...conv.transcript].reverse().find((t) => t.role === 'elder');
  return last ? [last.text] : [];
}

/** 대화에 열린 경보가 있으면 근거를 합치고 위험도를 올림, 없으면 새로 만듦 */
async function upsertAlert(
  store: Store, existing: AlertItem[], conversationId: string,
  reasonKind: AlertItem['reasonKind'], analysis: AnalyzeResult, evidence: string[],
): Promise<AlertItem> {
  const open = existing.find((a) => a.status === 'open');
  if (open) {
    const riskLevel = RANK[analysis.riskLevel] > RANK[open.riskLevel] ? analysis.riskLevel : open.riskLevel;
    const merged = await store.updateAlert(open.id, { evidence: [...new Set([...open.evidence, ...evidence])], riskLevel });
    existing.splice(existing.indexOf(open), 1, merged);
    return merged;
  }
  const created = await store.createAlert({ conversationId, riskLevel: analysis.riskLevel, reasonKind, evidence });
  existing.push(created);
  return created;
}

export async function endConversation(conversationId: string): Promise<ConversationRecord> {
  const store = db();
  const conv = await store.getConversation(conversationId);
  if (!conv) throw new HttpError(404, '대화를 찾을 수 없어요.');
  if (conv.status !== 'active') return conv;   // 두 번 눌러도 같은 결과
  if (!conv.transcript.some((t) => t.role === 'elder')) throw new HttpError(400, '아직 나눈 이야기가 없어요.');

  // 1. 분석 (대화 종료 시 1회)
  const analysis = await runWithConversation(conversationId, () => analyzeConversation({ transcript: conv.transcript }));
  await store.saveAnalysis(conversationId, analysis);
  const alerts = await store.listAlerts({ conversationId });
  const evidence = evidenceOf(analysis, conv);

  // 2. 차단: 서비스 호출 없음, crisis 경보 (대화 중 ruleHit 경보가 있으면 중복 생성하지 않음)
  if (analysis.riskLevel === 'block') {
    if (!alerts.some((a) => a.reasonKind === 'crisis')) {
      await store.createAlert({ conversationId, riskLevel: 'block', reasonKind: 'crisis', evidence });
    }
    await store.setStatus(conversationId, 'blocked');
    return (await store.getConversation(conversationId))!;
  }

  // 3. 서비스별 처리. 한 서비스가 실패해도 나머지는 진행
  const outcomes: ServiceOutcome[] = [];
  for (const serviceId of analysis.services) {
    try {
      outcomes.push(await runWithConversation(conversationId, () =>
        handleService({ serviceId, analysis, transcript: conv.transcript })));
    } catch (e) {
      console.error(`[end] handleService(${serviceId}) 실패`, e);
    }
  }
  await store.saveOutcomes(conversationId, outcomes);

  // 4. 높음 / 전문기관 필요 → 운영자 검토
  let review = false;
  if (analysis.riskLevel === 'high') {
    await upsertAlert(store, alerts, conversationId, 'risk', analysis, evidence);
    review = true;
  }
  if (analysis.needsExpert) {
    await upsertAlert(store, alerts, conversationId, 'expert', analysis, evidence);   // 이미 있으면 합침
    review = true;
  }

  // 5·6. 그 외: async가 있으면 waiting_match, 없으면 done (잡담 포함)
  const status = review ? 'pending_review' : outcomes.some((o) => o.mode === 'async') ? 'waiting_match' : 'done';
  await store.setStatus(conversationId, status);
  return (await store.getConversation(conversationId))!;
}
