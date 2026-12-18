// 어르신: 동의 → 대화 → 결과 (C)
import { Suspense } from 'react'
import { ElderApp } from '@/components/elder/ElderApp'
import { Loading } from '@/components/elder/Loading'

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ElderApp />
    </Suspense>
  )
}
