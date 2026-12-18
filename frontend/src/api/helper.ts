import type { CaseCard } from '@/types'
import { post, request, USE_MOCK } from './client'

const mocks = () => import('@/mocks/helper')

export async function listCases() {
  if (USE_MOCK) return (await mocks()).mockListCases()
  return request<CaseCard[]>('/api/helper/cases')
}

export async function acceptCase(id: string) {
  if (USE_MOCK) return (await mocks()).mockSetCaseStatus(id, 'matched')
  return post<CaseCard>(`/api/helper/cases/${encodeURIComponent(id)}/accept`)
}

export async function completeCase(id: string) {
  if (USE_MOCK) return (await mocks()).mockSetCaseStatus(id, 'done')
  return post<CaseCard>(`/api/helper/cases/${encodeURIComponent(id)}/complete`)
}
