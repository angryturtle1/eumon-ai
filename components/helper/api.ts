import { post, request, USE_MOCK } from '@/components/elder/apiClient'
import type { CaseCard } from '@/lib/types'

const mocks = () => import('./mock')

/** 수락 대기 + 진행 중 + 완료. (API 기본값은 수락 대기만이라, 탭마다 건수를 보이려고 셋 다 받는다) */
export async function listCases() {
  if (USE_MOCK) return (await mocks()).mockListCases()
  const lists = await Promise.all(
    ['', '?status=matched', '?status=done'].map((q) => request<CaseCard[]>(`/api/helper/cases${q}`)),
  )
  return lists.flat()
}

export async function acceptCase(id: string) {
  if (USE_MOCK) return (await mocks()).mockSetCaseStatus(id, 'matched')
  return post<CaseCard>(`/api/helper/cases/${encodeURIComponent(id)}/accept`)
}

export async function completeCase(id: string) {
  if (USE_MOCK) return (await mocks()).mockSetCaseStatus(id, 'done')
  return post<CaseCard>(`/api/helper/cases/${encodeURIComponent(id)}/complete`)
}
