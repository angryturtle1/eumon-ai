import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 대화 중 이탈 경고. (react-router의 useBlocker 대신)
 * - 새로고침·창 닫기: 브라우저 기본 경고(beforeunload)
 * - 뒤로가기: 같은 주소로 기록을 한 칸 더 쌓아 두고, 뒤로 가면 확인창을 띄운다
 * 대화 중 화면에는 다른 페이지로 가는 링크가 없으므로 이 두 경우만 막으면 된다.
 */
export function useLeaveGuard(active: boolean) {
  const [asking, setAsking] = useState(false)
  const leaving = useRef(false)

  useEffect(() => {
    if (!active) return
    leaving.current = false
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    const onPop = () => {
      if (!leaving.current) setAsking(true)
    }
    window.history.pushState(window.history.state, '', window.location.href)
    window.addEventListener('beforeunload', warn)
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('popstate', onPop)
    }
  }, [active])

  /** 계속 이야기하기: 막는 칸을 다시 쌓는다 */
  const stay = useCallback(() => {
    window.history.pushState(window.history.state, '', window.location.href)
    setAsking(false)
  }, [])

  /** 나가기: 원래 가려던 이전 화면으로 */
  const leave = useCallback(() => {
    leaving.current = true
    setAsking(false)
    window.history.back()
  }, [])

  return { asking, stay, leave }
}
