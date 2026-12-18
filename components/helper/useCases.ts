import { useEffect, useState } from 'react'
import { errorMessage } from '@/components/elder/apiClient'
import { acceptCase, completeCase, listCases } from './api'
import type { CaseCard } from '@/lib/types'

export function useCases() {
  const [cases, setCases] = useState<CaseCard[] | null>(null) // null = 불러오는 중
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    listCases().then(
      (c) => alive && setCases(c),
      (e) => {
        if (!alive) return
        setError(errorMessage(e))
        setCases([])
      },
    )
    return () => {
      alive = false
    }
  }, [])

  const run = async (fn: (id: string) => Promise<CaseCard>, id: string) => {
    setBusy(true)
    setError(null)
    try {
      const updated = await fn(id)
      setCases((cs) => cs?.map((c) => (c.conversationId === id ? updated : c)) ?? null)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return {
    cases,
    busy,
    error,
    accept: (id: string) => run(acceptCase, id),
    complete: (id: string) => run(completeCase, id),
  }
}
