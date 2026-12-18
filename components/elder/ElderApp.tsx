'use client'

import { useRouter } from 'next/navigation'
import { use, useEffect } from 'react'
import { browser } from 'react-dom'
import { useTts } from '@/lib/voice/useTts'
import { ChatView } from './ChatView'
import { ConfirmDialog } from './ConfirmDialog'
import { ConsentForm } from './ConsentForm'
import { useApplyFontScale } from './fontScale'
import { Header } from './Header'
import { ResultView } from './ResultView'
import { getElderId } from './session'
import { useConversation, type Stage } from './useConversation'
import { useLeaveGuard } from './useLeaveGuard'
import { SpeakerIcon } from './icons'

const STEPS: Record<Stage, { now: number; label: string }> = {
  consent: { now: 1, label: '동의' },
  chat: { now: 2, label: '이야기' },
  ending: { now: 3, label: '정리 중' },
  result: { now: 3, label: '결과' },
}

/** /elder. 가입한 기기가 아니면 초대코드 화면으로 보낸다. */
export function ElderApp() {
  use(browser('가입 정보(elderId)와 글자 크기·읽어 주기 설정이 이 기기 localStorage에 있다.'))
  useApplyFontScale()
  const router = useRouter()
  const elderId = getElderId()

  useEffect(() => {
    if (!elderId) router.replace('/elder/join')
  }, [elderId, router])

  if (!elderId) return null
  return <ElderFlow elderId={elderId} />
}

function ElderFlow({ elderId }: { elderId: string }) {
  const c = useConversation(elderId)
  const tts = useTts()
  const guard = useLeaveGuard(c.inProgress)

  // 읽어 주기는 답변을 받은 그 자리에서 (effect로 하지 않음)
  const send = async (text: string) => {
    const reply = await c.send(text)
    if (reply && tts.enabled) tts.speak(reply)
    return reply !== null
  }

  const ttsSetting = tts.supported && (
    <div className="settings__group">
      <span className="settings__label">소리</span>
      <button type="button" role="switch" className="switch-row" aria-checked={tts.enabled} onClick={tts.toggle}>
        <span className="switch-row__label">
          <SpeakerIcon /> AI 답변 읽어 주기
        </span>
        <span className="switch-row__state">
          <span aria-hidden="true">{tts.enabled ? '켜짐' : '꺼짐'}</span>
          <span className="switch" aria-hidden="true" />
        </span>
      </button>
    </div>
  )

  return (
    <>
      <Header
        title="EUMEON 다 이음 & Beyond"
        step={{ ...STEPS[c.stage], total: 3 }}
        settingsLabel={tts.supported ? '글자 크기 · 소리' : '글자 크기'}
        extraSettings={ttsSetting}
        onLeaveRequest={guard.request}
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
        open={guard.asking}
        title="이야기를 그만하고 나가실까요?"
        body="지금 나가시면 이 이야기를 이어서 하실 수 없어요."
        cancelLabel="계속 이야기하기"
        confirmLabel="나가기"
        onCancel={guard.stay}
        onConfirm={guard.leave}
      />
    </>
  )
}
