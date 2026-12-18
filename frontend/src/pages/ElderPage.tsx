import { useEffect } from 'react'
import { Navigate, useBlocker } from 'react-router-dom'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Header } from '@/components/Header'
import { ChatView } from '@/features/elder/components/ChatView'
import { ConsentForm } from '@/features/elder/components/ConsentForm'
import { ResultView } from '@/features/elder/components/ResultView'
import { useConversation, type Stage } from '@/features/elder/hooks/useConversation'
import { useTts } from '@/hooks/useTts'
import { getElderId } from '@/lib/session'

const STEPS: Record<Stage, { now: number; label: string }> = {
  consent: { now: 1, label: '동의' },
  chat: { now: 2, label: '이야기' },
  ending: { now: 3, label: '정리 중' },
  result: { now: 3, label: '결과' },
}

export default function ElderPage() {
  const elderId = getElderId()
  if (!elderId) return <Navigate to="/" replace />
  return <ElderFlow elderId={elderId} />
}

function ElderFlow({ elderId }: { elderId: string }) {
  const c = useConversation(elderId)
  const tts = useTts()

  // 대화 중 뒤로가기·새로고침·창 닫기 경고
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => c.inProgress && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!c.inProgress) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [c.inProgress])

  // 읽어 주기는 답변을 받은 그 자리에서 (effect로 하지 않음)
  const send = async (text: string) => {
    const reply = await c.send(text)
    if (reply && tts.enabled) tts.speak(reply)
    return reply !== null
  }

  const ttsSetting = tts.supported && (
    <div className="settings__group">
      <span className="settings__label">소리</span>
      <button type="button" className="btn btn--ghost" aria-pressed={tts.enabled} onClick={tts.toggle}>
        <span aria-hidden="true">🔊</span> AI 답변 읽어 주기: {tts.enabled ? '켜짐' : '꺼짐'}
      </button>
    </div>
  )

  return (
    <>
      <Header
        title="이음ON"
        step={{ ...STEPS[c.stage], total: 3 }}
        settingsLabel={tts.supported ? '글자 크기 · 소리' : '글자 크기'}
        extraSettings={ttsSetting}
      />
      <main className="page">
        {c.stage === 'consent' && <ConsentForm busy={c.busy} error={c.error} onStart={c.start} />}
        {c.stage === 'chat' && (
          <ChatView
            turns={c.turns}
            crisisNotice={c.crisisNotice}
            waiting={c.busy}
            error={c.error}
            onSend={send}
            onEnd={c.end}
          />
        )}
        {c.stage === 'ending' && (
          <section className="stack center" aria-live="polite">
            <h1>잠시만요…</h1>
            <p className="lead">이야기를 정리하고 있어요. 조금만 기다려 주세요.</p>
          </section>
        )}
        {c.stage === 'result' && c.record && <ResultView record={c.record} onAgain={c.reset} />}
      </main>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="이야기를 그만하고 나가실까요?"
        body="지금 나가시면 이 이야기를 이어서 하실 수 없어요."
        cancelLabel="계속 이야기하기"
        confirmLabel="나가기"
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  )
}
