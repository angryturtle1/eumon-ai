import { useCallback, useEffect, useState } from 'react'
import { cancelSpeech, getTtsEnabled, isTtsSupported, setTtsEnabled, speak as speakText } from '@/lib/voice/tts'

/** AI 답변 읽어 주기 켜고 끄기. 화면을 떠나면 읽던 소리를 멈춘다. */
export function useTts() {
  const [enabled, setEnabled] = useState(getTtsEnabled)

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      setTtsEnabled(!prev)
      return !prev
    })
  }, [])

  const speak = useCallback((text: string) => speakText(text), [])

  useEffect(() => () => cancelSpeech(), [])

  return { supported: isTtsSupported(), enabled, toggle, speak }
}
