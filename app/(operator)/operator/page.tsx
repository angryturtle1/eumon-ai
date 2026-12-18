// 운영자 경보 목록 (D)
import { AlertList } from '@/components/operator/AlertList';

export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-xl font-bold">경보</h1>
      <AlertList />
    </>
  );
}
