import type { ChatOutput, ConversationRecord } from '@/lib/types'
import { post, USE_MOCK } from './apiClient'

/** 어르신 화면이 다루는 대화 기록. 위험도·근거(analysis)와 요약(referral)은 타입에서부터 뺀다. */
export type ElderRecord = Omit<ConversationRecord, 'analysis' | 'referral'>
/** POST /api/conversations/:id/turn 응답 (docs/02 3번) */
export type TurnResponse = Pick<ChatOutput, 'reply' | 'isClarify' | 'crisisNotice'>
export type Consents = ConversationRecord['consents']

const mocks = () => import('./mock')

/** 서버 응답에 analysis·referral이 있어도 화면 상태에 넣지 않는다. */
function forElder(rec: ConversationRecord | ElderRecord): ElderRecord {
  const { id, elderId, createdAt, endedAt, consents, transcript, clarifyCount, outcomes, status } = rec
  return { id, elderId, createdAt, endedAt, consents, transcript, clarifyCount, outcomes, status }
}

export async function redeem(code: string) {
  if (USE_MOCK) return (await mocks()).mockRedeem(code)
  return post<{ elderId: string; displayName: string }>('/api/invite/redeem', { code })
}

export async function startConversation(elderId: string, consents: Consents) {
  const rec = USE_MOCK
    ? await (await mocks()).mockStart(elderId, consents)
    : await post<ConversationRecord>('/api/conversations', { elderId, consents })
  return forElder(rec)
}

export async function sendTurn(id: string, utterance: string): Promise<TurnResponse> {
  const r = USE_MOCK
    ? await (await mocks()).mockTurn(id, utterance)
    : await post<TurnResponse>(`/api/conversations/${encodeURIComponent(id)}/turn`, { utterance })
  return { reply: r.reply, isClarify: r.isClarify, crisisNotice: r.crisisNotice }
}

export async function endConversation(id: string) {
  const rec = USE_MOCK
    ? await (await mocks()).mockEnd(id)
    : await post<ConversationRecord>(`/api/conversations/${encodeURIComponent(id)}/end`)
  return forElder(rec)
}
