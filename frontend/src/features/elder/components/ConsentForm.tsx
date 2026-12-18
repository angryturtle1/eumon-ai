import { useRef, useState } from 'react'

interface Props {
  busy: boolean
  error: string | null
  onStart: (consents: { processing: boolean; share: boolean }) => void
}

// 동의 2종을 따로 받는다. 둘 다 체크해야 시작. 매 대화 시작 때마다 다시 보여 준다.
// 시작 버튼은 늘 눌리게 두고, 빠진 항목이 있으면 그 자리에 알려 준다.
export function ConsentForm({ busy, error, onStart }: Props) {
  const [processing, setProcessing] = useState(false)
  const [share, setShare] = useState(false)
  const [tried, setTried] = useState(false)
  const processingRef = useRef<HTMLInputElement>(null)
  const shareRef = useRef<HTMLInputElement>(null)
  const missing = tried && !(processing && share)

  const submit = () => {
    if (busy) return
    if (!processing || !share) {
      setTried(true)
      ;(!processing ? processingRef : shareRef).current?.focus()
      return
    }
    onStart({ processing, share })
  }

  return (
    <section className="stack">
      <h1>대화를 시작하기 전에</h1>
      <p className="lead">이 대화는 글로 바꿔 분석하고, 필요할 때 도움을 이어 드릴 수 있어요.</p>

      <label className="check">
        <input
          ref={processingRef}
          type="checkbox"
          name="consent-processing"
          checked={processing}
          aria-describedby="consent-missing"
          onChange={(e) => setProcessing(e.target.checked)}
        />
        <span>
          <span className="check__title">① 음성·민감정보 처리 동의 (필수)</span>
          <span className="check__desc">말씀하신 내용을 글로 바꿔 AI가 읽고 답해요. 목소리 녹음은 저장하지 않아요.</span>
        </span>
      </label>

      <label className="check">
        <input
          ref={shareRef}
          type="checkbox"
          name="consent-share"
          checked={share}
          aria-describedby="consent-missing"
          onChange={(e) => setShare(e.target.checked)}
        />
        <span>
          <span className="check__title">② 기관 제공 동의 (필수)</span>
          <span className="check__desc">꼭 필요할 때만, 담당자가 확인한 뒤 필요한 내용만 도움을 줄 기관에 전해요.</span>
        </span>
      </label>

      <p id="consent-missing" className={missing ? 'error' : 'sr-only'} aria-live="polite">
        {missing ? '두 가지에 모두 체크해 주셔야 시작할 수 있어요.' : ''}
      </p>
      {error && <p className="error" role="alert">{error}</p>}

      <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={submit}>
        {busy ? '잠시만요…' : '이야기 시작하기'}
      </button>
    </section>
  )
}
