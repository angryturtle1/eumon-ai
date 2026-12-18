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
