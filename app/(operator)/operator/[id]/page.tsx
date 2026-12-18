// 운영자 경보 상세 (D)
import { Suspense } from 'react';
import { AlertDetail } from '@/components/operator/AlertDetail';

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AlertDetail alertId={id} />;
}

export default function Page({ params }: PageProps<'/operator/[id]'>) {
  return (
    <Suspense fallback={<p className="text-neutral-500">불러오는 중…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}
