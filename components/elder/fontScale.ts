import { useLayoutEffect } from 'react'

// 글자 크기는 <html>의 --scale로 정한다 (eumon.css: .eumon { --u: 20px × --scale }). <html> 글자 크기는 바꾸지 않는다.
const KEY = 'eumon.fontScale'

export const SIZES = [
  { label: '보통', value: 1 },
  { label: '크게', value: 1.12 },   // 22px
  { label: '아주 크게', value: 1.25 }, // 25px: 360px 폰에서 한 줄 13자 안팎
]

export function loadFontScale(): number {
  try {
    const v = Number(localStorage.getItem(KEY))
    return SIZES.some((s) => s.value === v) ? v : 1
  } catch {
    return 1
  }
}

export function saveFontScale(v: number) {
  document.documentElement.style.setProperty('--scale', String(v))
  try {
    localStorage.setItem(KEY, String(v))
  } catch {
    /* 저장 실패해도 동작에는 지장 없음 */
  }
}

export function applySavedFontScale() {
  document.documentElement.style.setProperty('--scale', String(loadFontScale()))
}

let mounted = 0

/**
 * 어르신·도움자 화면이 떠 있는 동안 <html>에 .eumon-root(당겨서 새로고침 막기 등)와 저장된 글자 크기를 건다.
 * 화면이 숨겨지거나 사라지면 뺀다 → 운영자 화면에는 영향 없음.
 * 화면끼리 넘어갈 때(어르신 → 도움자) 붙이고 떼는 순서가 겹쳐도 되게 개수로 센다.
 */
export function useApplyFontScale() {
  useLayoutEffect(() => {
    mounted++
    document.documentElement.classList.add('eumon-root')
    applySavedFontScale()
    return () => {
      if (--mounted === 0) document.documentElement.classList.remove('eumon-root')
    }
  }, [])
}
