// D의 API(docs/02 3번)만 호출한다. 어르신·도움자 화면이 같이 쓴다.
// NEXT_PUBLIC_USE_MOCK=1 이면 화면 자체 mock(components/*/mock.ts), 그 외에는 실제 API.
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === '1'

const FALLBACK = '문제가 생겼어요. 잠시 후 다시 해 주세요.'

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    })
  } catch {
    throw new Error('연결이 잘 안 돼요. 잠시 후 다시 해 주세요.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((body as { error?: string }).error ?? FALLBACK)
  return body as T
}

export const post = <T>(path: string, data?: unknown) =>
  request<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) })

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : FALLBACK)
