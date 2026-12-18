import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-6">
      <h1 className="text-3xl font-bold">이음ON</h1>
      <Link className="rounded-lg border p-4 text-xl" href="/elder">어르신</Link>
      <Link className="rounded-lg border p-4 text-xl" href="/helper">도움자</Link>
      <Link className="rounded-lg border p-4 text-xl" href="/operator">운영자</Link>
    </main>
  );
}
