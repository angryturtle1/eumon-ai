// 도움자: 접수 목록 (C)
import { Suspense } from 'react'
import { Loading } from '@/components/elder/Loading'
import { HelperApp } from '@/components/helper/HelperApp'

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <HelperApp />
    </Suspense>
  )
}
