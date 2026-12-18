// 어르신 화면 공통 틀 (C). 스타일은 .eumon 안에만 적용된다.
import '@/components/elder/eumon.css'
import { eumonViewport } from '@/components/elder/viewport'

export const viewport = eumonViewport

export default function ElderLayout({ children }: LayoutProps<'/elder'>) {
  return <div className="eumon">{children}</div>
}
