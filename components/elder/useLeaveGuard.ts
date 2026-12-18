import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 대화 중 이탈 경고. (react-router의 useBlocker 대신)
 * - 새로고침·창 닫기: 브라우저 기본 경고(beforeunload)
 * - 뒤로가기: 같은 주소로 기록을 한 칸 더 쌓아 두고, 뒤로 가면 확인창을 띄운다
 * - 화면 안 링크(상단 로고): request(href)로 확인창을 띄우고, 나가기를 누르면 그 주소로 간다
 */
export function useLeaveGuard(active: boolean) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const leaving = useRef(false)
  const target = useRef<string | null>(null) // null이면 뒤로가기로 연 확인창

  useEffect(() => {
    if (!active) return
    leaving.current = false
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    const onPop = () => {
      if (leaving.current) return
      target.current = null
      setAsking(true)
    }
    window.history.pushState(window.history.state, '', window.location.href)
    window.addEventListener('beforeunload', warn)
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('popstate', onPop)
    }
  }, [active])

  /** 링크로 나가려 할 때. 막았으면 true (확인창을 띄움), 대화 중이 아니면 false (그냥 이동) */
  const request = useCallback(
    (href: string) => {
      if (!active) return false
      target.current = href
      setAsking(true)
      return true
    },
    [active],
  )

  /** 계속 이야기하기. 뒤로가기로 열렸으면 막는 칸을 다시 쌓는다 */
  const stay = useCallback(() => {
    if (target.current === null) window.history.pushState(window.history.state, '', window.location.href)
    target.current = null
    setAsking(false)
  }, [])

  /** 나가기: 로고로 열었으면 그 주소로, 뒤로가기로 열었으면 원래 가려던 이전 화면으로 */
  const leave = useCallback(() => {
    leaving.current = true
    setAsking(false)
    const href = target.current
    target.current = null
    if (href) router.push(href)
    else window.history.back()
  }, [router])

  return { asking, request, stay, leave }
}
