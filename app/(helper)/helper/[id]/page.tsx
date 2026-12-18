// 도움자: 과제카드 상세 (C)
import { Suspense } from 'react'
import { Loading } from '@/components/elder/Loading'
import { HelperApp } from '@/components/helper/HelperApp'

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <HelperApp caseId={decodeURIComponent(id)} />
}

export default function Page({ params }: PageProps<'/helper/[id]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  )
}
