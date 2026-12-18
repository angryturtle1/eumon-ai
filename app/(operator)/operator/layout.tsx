import Link from "next/link";

// 운영자 화면 공통 틀 (D). 운영자만 보는 화면이며 요약은 어르신에게 보이지 않습니다.
export default function OperatorLayout({ children }: LayoutProps<'/operator'>) {
  return (
    <div className="min-h-full flex-1 bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3">
          <Link href="/" className="font-bold" aria-label="이음 & Beyond 운영자, 처음 화면으로">
            이음 & Beyond 운영자
          </Link>
          <span className="text-sm text-neutral-500">협력 복지관 · 가상 데이터</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6">{children}</main>
    </div>
  );
}
