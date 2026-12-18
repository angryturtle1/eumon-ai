'use client'

import { useApplyFontScale } from './fontScale'

/** 서버에서 그리는 화면(첫 화면 등)에 저장된 글자 크기를 적용한다. 그리는 것은 없다. */
export function ApplyFontScale() {
  useApplyFontScale()
  return null
}
