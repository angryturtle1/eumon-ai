import type { ConversationRecord, TurnResponse } from '@/types'
import { post, USE_MOCK } from './client'

const mocks = () => import('@/mocks/elder')

/**
 * 어르신 화면에 필요한 필드만 남긴다.
 * 서버 응답에 analysis(위험도·근거)·referral(요약)이 있어도 화면 상태에 넣지 않는다.
 */
function forElder(rec: ConversationRecord): ConversationRecord {
  const { id, elderId, createdAt, endedAt, consents, transcript, clarifyCount, outcomes, status } = rec
  return { id, elderId, createdAt, endedAt, consents, transcript, clarifyCount, outcomes, status }
}

export async function startConversation(elderId: string, consents: { processing: boolean; share: boolean }) {
  const rec = USE_MOCK
    ? await (await mocks()).mockStart(elderId, consents)
    : await post<ConversationRecord>('/api/conversations', { elderId, consents })
  return forElder(rec)
}

export async function sendTurn(id: string, utterance: string): Promise<TurnResponse> {
  const r = USE_MOCK
    ? await (await mocks()).mockTurn(id, utterance)
    : await post<TurnResponse>(`/api/conversations/${id}/turn`, { utterance })
  return { reply: r.reply, isClarify: r.isClarify, crisisNotice: r.crisisNotice }
}

export async function endConversation(id: string) {
  const rec = USE_MOCK
    ? await (await mocks()).mockEnd(id)
    : await post<ConversationRecord>(`/api/conversations/${id}/end`)
  return forElder(rec)
}
