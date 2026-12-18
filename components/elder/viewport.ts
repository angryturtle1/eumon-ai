import type { Viewport } from 'next'

// 어르신·도움자 화면 공통 (폰 웹앱). 확대는 막지 않는다.
// 키보드가 올라오면 화면 높이를 줄여 입력창이 가려지지 않게 한다 (interactiveWidget).
export const eumonViewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#f2f2f7',
}
