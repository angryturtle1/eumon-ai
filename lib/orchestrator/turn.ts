// POST /api/conversations/:id/turn 의 본체
import { db } from '@/lib/db';
import type { ChatOutput } from '@/lib/types';
import { chatTurn, runWithConversation } from './deps';
import { HttpError } from './errors';

export async function runTurn(conversationId: string, utterance: string): Promise<Omit<ChatOutput, 'ruleHit'>> {
  const text = utterance.trim();
  if (!text) throw new HttpError(400, '말씀(utterance)이 비어 있어요.');

  const store = db();
  const conv = await store.getConversation(conversationId);
  if (!conv) throw new HttpError(404, '대화를 찾을 수 없어요.');
  if (conv.status !== 'active') throw new HttpError(409, '이미 끝난 대화예요.');

  // LLM 호출 수·토큰을 대화 단위로 집계 (eval의 대화당 호출 비용)
  const out = await runWithConversation(conversationId, () =>
    chatTurn({ utterance: text, history: conv.transcript, clarifyCount: conv.clarifyCount }));
  // 되묻기는 최대 2회. 엔진이 어겨도 여기서 한 번 더 막음
  const isClarify = out.isClarify && conv.clarifyCount < 2;
  await store.addTurns(
    conversationId,
    [{ role: 'elder', text }, { role: 'ai', text: out.reply }],
    conv.clarifyCount + (isClarify ? 1 : 0),
  );

  // 차단 표현: 요약을 기다리지 않고 즉시 운영자 경보 (대화당 하나, 이후 발화는 근거에 합침)
  if (out.ruleHit) {
    const existing = (await store.listAlerts({ conversationId })).find((a) => a.reasonKind === 'crisis');
    if (existing) {
      await store.updateAlert(existing.id, { evidence: [...new Set([...existing.evidence, text])] });
    } else {
      await store.createAlert({ conversationId, riskLevel: 'block', reasonKind: 'crisis', evidence: [text] });
    }
  }

  return { reply: out.reply, isClarify, crisisNotice: out.ruleHit ? out.crisisNotice : undefined };
}
