import { useCallback, useEffect, useRef, useState } from 'react'
import { cancelSpeech } from '@/lib/voice/tts'
import { isSttSupported, startStt, type SttSession } from '@/lib/voice/stt'

/** 음성 입력. 인식된 글자는 onText로 넘기기만 하고, 보내기는 사용자가 직접 한다. */
export function useSpeechInput(onText: (text: string) => void) {
  const session = useRef<SttSession | null>(null)
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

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
      onError: (m) => {
        session.current = null
        setMessage(m)
        setListening(false)
      },
    })
    session.current = s
    setListening(!!s)
  }, [onText])

  useEffect(() => () => session.current?.abort(), [])

  return { supported: isSttSupported(), listening, message, toggle, discard }
}
