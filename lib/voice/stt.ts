// 브라우저 Web Speech API 음성 입력. 음성 원본은 저장·전송하지 않고 글자만 받는다.
// 지원하지 않으면 isSttSupported()가 false → 화면은 글 입력만 보여 준다.

interface SpeechAlt {
  transcript: string
}
interface SpeechResultItem {
  isFinal: boolean
  0: SpeechAlt
}
interface SpeechEventLike {
  resultIndex: number
  results: ArrayLike<SpeechResultItem>
}
interface RecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: SpeechEventLike) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionCtor = new () => RecognitionLike

function getCtor(): RecognitionCtor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor
    webkitSpeechRecognition?: RecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export function isSttSupported(): boolean {
  return typeof window !== 'undefined' && !!getCtor()
}

export interface SttHandlers {
  /** 인식 중/인식된 글자 전체(지금까지). 입력창에 먼저 보여 주고 어르신이 고칠 수 있게 한다. */
  onText: (text: string) => void
  onEnd: () => void
  /** 사람이 읽을 수 있는 오류 문구. blocked면 이 기기에서 마이크를 쓸 수 없는 상태(권한 거부·마이크 없음) */
  onError: (message: string, blocked: boolean) => void
}

export interface SttSession {
  /** 지금까지 들은 말을 확정하고 멈춤 */
  stop: () => void
  /** 결과를 버리고 즉시 멈춤 (보내기를 누른 뒤 늦게 오는 결과 방지) */
  abort: () => void
}

/** 다시 눌러도 소용없는 오류: '말로 하기'를 끈다 */
const BLOCKING = new Set(['not-allowed', 'service-not-allowed', 'audio-capture'])

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': '마이크를 사용할 수 없어요. 글로 써서 이야기해 주세요.',
  'service-not-allowed': '마이크를 사용할 수 없어요. 글로 써서 이야기해 주세요.',
  'no-speech': '말씀이 들리지 않았어요. 다시 눌러 보시거나 글로 써 주세요.',
  'audio-capture': '마이크를 찾지 못했어요. 글로 써서 이야기해 주세요.',
  network: '음성 인식이 잘 안 돼요. 글로 써서 이야기해 주세요.',
}

export function startStt(handlers: SttHandlers): SttSession | null {
  const Ctor = getCtor()
  if (!Ctor) {
    handlers.onError('이 브라우저에서는 음성 입력을 쓸 수 없어요. 글로 써 주세요.', true)
    return null
  }
  const rec = new Ctor()
  rec.lang = 'ko-KR'
  rec.continuous = false // 말을 멈추면 끝남 → 자동으로 보내지 않고 입력창에만 채운다
  rec.interimResults = true

  rec.onresult = (e) => {
    let text = ''
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
    handlers.onText(text.trim())
  }
  rec.onerror = (e) => {
    if (e.error === 'aborted') return
    handlers.onError(ERROR_MESSAGES[e.error] ?? '음성 입력에 문제가 생겼어요. 글로 써 주세요.', BLOCKING.has(e.error))
  }
  rec.onend = () => handlers.onEnd()

  try {
    rec.start()
  } catch {
    handlers.onError('음성 입력을 시작하지 못했어요. 글로 써 주세요.', false)
    return null
  }
  return {
    stop: () => rec.stop(),
    abort: () => {
      rec.onresult = null
      rec.onerror = null
      rec.onend = null
      rec.abort()
    },
  }
}
