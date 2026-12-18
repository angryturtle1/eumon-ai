import { useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { errorMessage } from '@/api/client'
import { redeem } from '@/api/invite'
import { Header } from '@/components/Header'
import { clearElderId, getElderId, setElderId } from '@/lib/session'

// 이 화면의 할 일: 초대코드 입력. 이미 가입한 기기면 바로 대화로 간다 (/?new 로 다시 입력 가능).
export default function InvitePage() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const wantsNew = params.has('new')
  const inputRef = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!wantsNew && getElderId()) return <Navigate to="/elder" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!code.trim()) {
      setError('초대코드를 입력해 주세요. 복지관에서 받은 종이나 문자에 적혀 있어요.')
      inputRef.current?.focus()
      return
    }
    setBusy(true)
    setError(null)
    try {
      const r = await redeem(code.trim())
      if (wantsNew) clearElderId()
      setElderId(r.elderId)
      nav('/elder', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      inputRef.current?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header title="이음ON" />
      <main className="page">
        <form className="stack" onSubmit={submit} noValidate>
          <h1>이음ON에 오신 것을 환영합니다</h1>
          <p className="lead">가까운 복지관에서 받은 초대코드를 입력해 주세요.</p>
          <label htmlFor="code" className="label">초대코드</label>
          <input
            id="code"
            ref={inputRef}
            name="inviteCode"
            className="input"
            value={code}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="예: ABC-123…"
            aria-invalid={!!error}
            aria-describedby={error ? 'code-error' : undefined}
            onChange={(e) => setCode(e.target.value)}
          />
          {error && (
            <p id="code-error" className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
            {busy ? '확인하는 중…' : '시작하기'}
          </button>
          <p className="hint">초대코드는 협력 복지관이 발급해 드려요.</p>
        </form>
      </main>
    </>
  )
}
