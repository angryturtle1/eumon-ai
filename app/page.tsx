// 첫 화면 (C). 어르신 시작 + 도움자·운영자 입구
import '@/components/elder/eumon.css'
import { Home } from '@/components/elder/Home'
import { eumonViewport } from '@/components/elder/viewport'

export const viewport = eumonViewport

export default function Page() {
  return <Home />
}
