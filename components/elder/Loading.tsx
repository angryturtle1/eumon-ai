// 브라우저에서만 그리는 화면(use(browser()))이 준비될 때까지 보이는 자리. 서버에서도 그린다.
export function Loading() {
  return (
    <main className="page" aria-busy="true">
      <p className="lead" aria-live="polite">잠시만요…</p>
    </main>
  )
}
