import { post, USE_MOCK } from './client'

export async function redeem(code: string) {
  if (USE_MOCK) return (await import('@/mocks/elder')).mockRedeem(code)
  return post<{ elderId: string; displayName: string }>('/api/invite/redeem', { code })
}
