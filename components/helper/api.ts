import { post, request, USE_MOCK } from '@/components/elder/apiClient'
import type { CaseCard } from '@/lib/types'

const mocks = () => import('./mock')

/** 수락 대기 + 진행 중. (API 기본값은 수락 대기만이라, 수락한 건을 완료하러 다시 들어올 수 있게 같이 받는다) */
export async function listCases() {
  if (USE_MOCK) return (await mocks()).mockListCases()
  const [waiting, matched] = await Promise.all([
    request<CaseCard[]>('/api/helper/cases'),
    request<CaseCard[]>('/api/helper/cases?status=matched'),
  ])
  return [...waiting, ...matched]
}

export async function acceptCase(id: string) {
  if (USE_MOCK) return (await mocks()).mockSetCaseStatus(id, 'matched')
  return post<CaseCard>(`/api/helper/cases/${encodeURIComponent(id)}/accept`)
}

export async function completeCase(id: string) {
  if (USE_MOCK) return (await mocks()).mockSetCaseStatus(id, 'done')
  return post<CaseCard>(`/api/helper/cases/${encodeURIComponent(id)}/complete`)
}
