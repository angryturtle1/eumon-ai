// 선 아이콘 (SF Symbols 느낌). 이모지는 기기마다 모양이 달라서 쓰지 않는다.
// 모두 장식용(aria-hidden): 뜻은 옆의 글자가 전한다.
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>

function Base({ children, ...p }: P) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1.1em"
      height="1.1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...p}
    >
      {children}
    </svg>
  )
}

export const MicIcon = (p: P) => (
  <Base {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </Base>
)

export const StopIcon = (p: P) => (
  <Base {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" />
  </Base>
)

export const PhoneIcon = (p: P) => (
  <Base {...p}>
    <path d="M6.6 3.5h-2a1.5 1.5 0 0 0-1.5 1.6 17 17 0 0 0 15.8 15.8 1.5 1.5 0 0 0 1.6-1.5v-2a1.5 1.5 0 0 0-1.2-1.5l-3-.7a1.5 1.5 0 0 0-1.5.5l-1 1.2a12 12 0 0 1-5.2-5.2l1.2-1a1.5 1.5 0 0 0 .5-1.5l-.7-3a1.5 1.5 0 0 0-1.5-1.2Z" />
  </Base>
)

export const SpeakerIcon = (p: P) => (
  <Base {...p}>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </Base>
)

export const TextSizeIcon = (p: P) => (
  <Base {...p}>
    <path d="M3 18 7.5 6 12 18M4.6 14h5.8M14 18l3-8 3 8M15 15.5h4" />
  </Base>
)

export const ChevronRight = (p: P) => (
  <Base strokeWidth={2.6} {...p}>
    <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
  </Base>
)

export const ChevronLeft = (p: P) => (
  <Base strokeWidth={2.6} {...p}>
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </Base>
)

export const AlertIcon = (p: P) => (
  <Base {...p}>
    <path d="M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9.5v4.5M12 17.2v.1" />
  </Base>
)

export const InboxIcon = (p: P) => (
  <Base {...p}>
    <path d="M3.5 13.5 6 5.5h12l2.5 8M3.5 13.5V18a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-4.5M3.5 13.5h5l1 2h5l1-2h5" />
  </Base>
)

export const CheckCircleIcon = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.5 12.2 2.4 2.4 4.6-4.8" />
  </Base>
)

export const ChatIcon = (p: P) => (
  <Base {...p}>
    <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z" />
  </Base>
)

export const SearchIcon = (p: P) => (
  <Base {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </Base>
)

/** 첫 화면 표지: 두 고리가 이어진 모양 (이음) */
export function EumonMark({ size = 96 }: { size?: number }) {
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} aria-hidden="true" focusable="false" className="mark">
      <rect width="96" height="96" rx="22" fill="var(--accent)" />
      <circle cx="38" cy="48" r="17" fill="none" stroke="#fff" strokeWidth="7" />
      <circle cx="58" cy="48" r="17" fill="none" stroke="#fff" strokeWidth="7" opacity=".72" />
    </svg>
  )
}
