import { useState } from 'react'
import { errorMessage } from '@/api/client'
import { endConversation, sendTurn, startConversation } from '@/api/conversations'
import type { ChatTurn, ConversationRecord } from '@/types'

export type Stage = 'consent' | 'chat' | 'ending' | 'result'

/** 동의 → 대화 → 종료 → 결과 흐름 전체 상태. 위험도·분석 결과는 다루지 않는다. */
export function useConversation(elderId: string) {
  const [stage, setStage] = useState<Stage>('consent')
  const [convId, setConvId] = useState<string | null>(null)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [crisisNotice, setCrisisNotice] = useState<string | null>(null)
  const [record, setRecord] = useState<ConversationRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const start = async (consents: { processing: boolean; share: boolean }) => {
    setBusy(true)
    setError(null)
    try {
      const rec = await startConversation(elderId, consents)
      setConvId(rec.id)
      setTurns([])
      setCrisisNotice(null)
      setStage('chat')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  /** 성공하면 AI 답변, 실패하면 null (입력창 글을 지우지 않기 위해). */
  const send = async (text: string): Promise<string | null> => {
    if (!convId) return null
    setBusy(true)
    setError(null)
    setTurns((t) => [...t, { role: 'elder', text }])
    try {
      const r = await sendTurn(convId, text)
      if (r.crisisNotice) setCrisisNotice(r.crisisNotice) // 즉시 표시
      setTurns((t) => [...t, { role: 'ai', text: r.reply }])
      return r.reply
    } catch (e) {
      setTurns((t) => t.slice(0, -1))
      setError(errorMessage(e))
      return null
    } finally {
      setBusy(false)
    }
  }

  const end = async () => {
    if (!convId) return
    setStage('ending')
    setError(null)
    try {
      setRecord(await endConversation(convId))
      setStage('result')
    } catch (e) {
      setError(errorMessage(e))
      setStage('chat')
    }
  }

  /** 처음으로. 매 대화마다 동의 안내를 다시 보여 준다. */
  const reset = () => {
    setConvId(null)
    setRecord(null)
    setTurns([])
    setCrisisNotice(null)
    setError(null)
    setStage('consent')
  }

  /** 나가면 이어서 할 수 없는 상태인가 */
  const inProgress = (stage === 'chat' && turns.length > 0) || stage === 'ending'

  return { stage, turns, crisisNotice, record, busy, error, inProgress, start, send, end, reset }
}
