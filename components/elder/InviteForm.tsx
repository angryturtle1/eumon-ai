'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { use, useEffect, useRef, useState, type FormEvent } from 'react'
import { browser } from 'react-dom'
import { redeem } from './api'
import { errorMessage } from './apiClient'
import { useApplyFontScale } from './fontScale'
import { Header } from './Header'

const DEMO_ANY_CODE = process.env.NEXT_PUBLIC_STRICT_INVITE !== '1'
import { clearElderId, getElderId, setElderId } from './session'

// /elder/join. 이 화면의 할 일: 초대코드 입력.
// 이미 가입한 기기면 바로 대화로 간다 (/elder/join?new 로 다시 입력 가능).
export function InviteForm() {
  use(browser('가입 여부(elderId)와 글자 크기 설정이 이 기기 localStorage에 있다.'))
  useApplyFontScale()
  const router = useRouter()
  const wantsNew = useSearchParams().has('new')
  const joined = !wantsNew && !!getElderId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (joined) router.replace('/elder')
  }, [joined, router])

  if (joined) return null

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
      router.replace('/elder')
    } catch (err) {
      setError(errorMessage(err))
      inputRef.current?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header title="EUMEON 다 이음 & Beyond" />
      <main className="page">
        <form className="stack" onSubmit={submit} noValidate>
          <h1>EUMEON 다 이음 & Beyond에 오신 것을 환영합니다</h1>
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
            placeholder="예: EUMON-0000"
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
          {DEMO_ANY_CODE && <p className="hint">시연 중에는 아무 코드나 넣어도 시작할 수 있어요.</p>}
        </form>
      </main>
    </>
  )
}
