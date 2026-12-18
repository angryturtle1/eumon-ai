import { useEffect, useRef, useState } from 'react'
import { useSpeechInput } from '@/lib/voice/useSpeechInput'
import type { ChatTurn } from '@/lib/types'
import { CrisisCalls, CrisisCard } from './CrisisCard'
import { ChatIcon, MicIcon, StopIcon } from './icons'

const EXAMPLES = ['요즘 말할 사람이 없어서 심심해요', '제가 받을 수 있는 복지 도움이 있는지 궁금해요', '오늘은 그냥 이야기를 좀 하고 싶어요']

interface Props {
  turns: ChatTurn[]
  crisisNotice: string | null
  waiting: boolean
  error: string | null
  /** 성공하면 true */
  onSend: (text: string) => Promise<boolean>
  onEnd: () => void
}

// 이 화면의 할 일: 이야기하기(쓰기/말하기 → 보내기). 끝낼 때만 "이야기 마치기".
export function ChatView({ turns, crisisNotice, waiting, error, onSend, onEnd }: Props) {
  const [text, setText] = useState('')
  const [emptyTried, setEmptyTried] = useState(false)
  const speech = useSpeechInput(setText) // 먼저 입력창에 보여 주고, 보내기는 직접 누른다
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const turnCount = turns.length

  // 새 말풍선이 생길 때만 아래로. 위기 안내가 처음 뜬 순간에는 위기 카드가 포커스를 가져간다.
  const crisisSeen = useRef(false)
  useEffect(() => {
    if (crisisNotice && !crisisSeen.current) {
      crisisSeen.current = true
      return
    }
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turnCount, waiting, crisisNotice])

  const help =
    speech.message ??
    (emptyTried && !text.trim()
      ? '보낼 말씀을 먼저 써 주시거나 말로 해 주세요.'
      : speech.listening
        ? '말씀이 끝나면 글을 확인하고, 고칠 곳은 고친 뒤 보내기를 눌러 주세요.'
        : '')

  /** 예시 말: 바로 보내지 않고 입력창에 넣어, 고치거나 그대로 보내게 한다 */
  const pick = (example: string) => {
    setText(example)
    setEmptyTried(false)
    inputRef.current?.focus()
  }

  const send = async () => {
    const t = text.trim()
    if (waiting) return
    if (!t) {
      setEmptyTried(true)
      inputRef.current?.focus()
      return
    }
    speech.discard()
    setEmptyTried(false)
    setText('')
    if (!(await onSend(t))) setText(t) // 실패하면 글을 지우지 않는다
  }

  return (
    <section className="chat" aria-labelledby="chat-title">
      <h1 id="chat-title" className="sr-only">AI와 이야기하기</h1>
      {crisisNotice && <CrisisCard notice={crisisNotice} />}

      <div className={turns.length === 0 ? 'chat__log chat__log--empty' : 'chat__log'} aria-live="polite">
        {turns.length === 0 && (
          <article className="card greet">
            <span className="greet__who">
              <ChatIcon /> AI
            </span>
            <p className="greet__text">
              안녕하세요. 오늘 하루는 어떠셨어요? 편하게 말씀해 주세요. 혼잣말처럼 이야기하셔도 괜찮아요.
            </p>
            <div className="chips" role="group" aria-labelledby="chips-label">
              <span id="chips-label" className="chips__label">이렇게 말씀하셔도 돼요 (누르면 입력창에 들어가요)</span>
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" className="chip" onClick={() => pick(ex)}>
                  “{ex}”
                </button>
              ))}
            </div>
          </article>
        )}
        {turns.map((t, i) => (
          <div key={i} className={`bubble bubble--${t.role}`}>
            <span className="bubble__who">{t.role === 'ai' ? 'AI' : '나'}</span>
            {t.text}
          </div>
        ))}
        {waiting && <div className="bubble bubble--ai bubble--typing">잠시만요…</div>}
        <div ref={bottom} />
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {/* 입력창 바로 위(스크롤 영역)에 둔다 → 고정 영역을 작게 유지 */}
      {turns.length > 0 && (
        <button type="button" className="btn btn--secondary btn--block" disabled={waiting} onClick={onEnd}>
          이야기 마치기
        </button>
      )}

      <div className="composer">
        {crisisNotice && <CrisisCalls notice={crisisNotice} row />}

        <label className="sr-only" htmlFor="utterance">하실 말씀</label>
        <textarea
          id="utterance"
          name="utterance"
          ref={inputRef}
          rows={2}
          value={text}
          aria-invalid={emptyTried && !text.trim()}
          aria-describedby="utterance-help"
          placeholder={speech.listening ? '듣고 있어요. 말씀해 주세요…' : '여기에 글로 쓰셔도 돼요…'}
          onChange={(e) => setText(e.target.value)}
        />
        <p id="utterance-help" className={help ? 'hint' : 'sr-only'} aria-live="polite">
          {help}
        </p>

        <div className="composer__row">
          <button
            type="button"
            className="btn btn--ghost"
            aria-pressed={speech.listening}
            disabled={!speech.available}
            aria-describedby={speech.available ? undefined : speech.message ? 'utterance-help' : 'mic-off'}
            onClick={speech.toggle}
          >
            {speech.listening ? <StopIcon /> : <MicIcon />}
            {speech.listening ? '멈추기' : '말로 하기'}
          </button>
          <button type="button" className="btn btn--primary" disabled={waiting} onClick={send}>
            {waiting ? '잠시만요…' : '보내기'}
          </button>
        </div>
        {!speech.available && !speech.message && (
          <p id="mic-off" className="hint">이 기기에서는 말로 하기를 쓸 수 없어요. 글로 써 주세요.</p>
        )}
      </div>
    </section>
  )
}
