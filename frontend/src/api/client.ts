// D의 API(docs/02 3번)만 호출한다. VITE_USE_MOCK=0 이면 실제 API, 그 외에는 mock.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== '0'
const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? ''

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch {
    throw new Error('연결이 잘 안 돼요. 잠시 후 다시 해 주세요.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((body as { error?: string }).error ?? '문제가 생겼어요. 잠시 후 다시 해 주세요.')
  }
  return body as T
}

export const post = <T>(path: string, data?: unknown) =>
  request<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) })

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : '문제가 생겼어요. 잠시 후 다시 해 주세요.'
