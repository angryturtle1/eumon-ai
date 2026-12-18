// 어르신: 초대코드 입력 (C)
import { Suspense } from 'react'
import { InviteForm } from '@/components/elder/InviteForm'
import { Loading } from '@/components/elder/Loading'

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <InviteForm />
    </Suspense>
  )
}
