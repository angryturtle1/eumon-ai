// AI 답변 읽어 주기 (브라우저 speechSynthesis). 켜고 끄기 상태는 이 브라우저에만 기억한다.
const KEY = 'eumon.tts'

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function getTtsEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function setTtsEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    /* 저장 실패해도 동작에는 지장 없음 */
  }
  if (!on) cancelSpeech()
}

export function speak(text: string) {
  if (!isTtsSupported() || !text) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ko-KR'
  u.rate = 0.9 // 조금 천천히
  window.speechSynthesis.speak(u)
}

export function cancelSpeech() {
  if (isTtsSupported()) window.speechSynthesis.cancel()
}
