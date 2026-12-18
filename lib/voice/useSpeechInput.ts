import { useCallback, useEffect, useRef, useState } from 'react'
import { cancelSpeech } from './tts'
import { isSttSupported, startStt, type SttSession } from './stt'

/** 음성 입력. 인식된 글자는 onText로 넘기기만 하고, 보내기는 사용자가 직접 한다. */
export function useSpeechInput(onText: (text: string) => void) {
  const session = useRef<SttSession | null>(null)
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(false) // 권한 거부·마이크 없음

  /** 결과를 버리고 멈춤. 보내기 직전에 불러서 보낸 글이 다시 채워지지 않게 한다. */
  const discard = useCallback(() => {
    session.current?.abort()
    session.current = null
    setListening(false)
  }, [])

  const toggle = useCallback(() => {
    setMessage(null)
    if (session.current) {
      session.current.stop() // 들은 말은 입력창에 남긴다
      return
    }
    cancelSpeech() // AI 읽어 주기 소리가 마이크에 들어가지 않게
    const s = startStt({
      onText,
      onEnd: () => {
        session.current = null
        setListening(false)
      },
      onError: (m, isBlocked) => {
        session.current = null
        setMessage(m)
        setListening(false)
        if (isBlocked) setBlocked(true)
      },
    })
    session.current = s
    setListening(!!s)
  }, [onText])

  useEffect(() => () => session.current?.abort(), [])

  /** 말로 하기를 쓸 수 있는가. false면 버튼을 비활성으로 보여 준다 (숨기지 않음) */
  const available = isSttSupported() && !blocked
  return { available, listening, message, toggle, discard }
}
