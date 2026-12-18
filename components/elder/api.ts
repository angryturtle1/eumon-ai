import type { ChatOutput, ConversationRecord } from '@/lib/types'
import { ApiError, post, USE_MOCK } from './apiClient'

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

/**
 * 시연용: 등록되지 않은 초대코드도 받아 준다. 서버가 '없는 코드(404)'라고 하면
 * 가상 데모 어르신 3명(D의 시드와 같은 코드) 중 한 명으로 잇는다. 같은 코드 → 늘 같은 사람.
 * 실제 운영처럼 막으려면 NEXT_PUBLIC_STRICT_INVITE=1.
 */
const ANY_CODE = process.env.NEXT_PUBLIC_STRICT_INVITE !== '1'
const DEMO_CODES = ['EUMON-1001', 'EUMON-1002', 'EUMON-1003']

function demoCodeFor(code: string) {
  let h = 0
  for (const ch of code.trim().toUpperCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return DEMO_CODES[h % DEMO_CODES.length]
}

type Redeemed = { elderId: string; displayName: string }

export async function redeem(code: string): Promise<Redeemed> {
  if (USE_MOCK) return (await mocks()).mockRedeem(code)
  try {
    return await post<Redeemed>('/api/invite/redeem', { code })
  } catch (e) {
    if (!ANY_CODE || !(e instanceof ApiError) || e.status !== 404) throw e
    return post<Redeemed>('/api/invite/redeem', { code: demoCodeFor(code) })
  }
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
