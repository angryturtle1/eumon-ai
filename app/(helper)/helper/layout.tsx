// 도움자 화면 공통 틀 (C). 어르신 화면과 같은 스타일(.eumon)을 쓴다.
import '@/components/elder/eumon.css'
import { PretendardFont } from '@/components/elder/PretendardFont'
import { eumonViewport } from '@/components/elder/viewport'

export const viewport = eumonViewport

export default function HelperLayout({ children }: LayoutProps<'/helper'>) {
  return (
    <div className="eumon">
      <PretendardFont />
      {children}
    </div>
  )
}
