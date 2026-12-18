import type { CaseCard, ServiceId } from '@/lib/types'

export const STATUS_LABEL: Record<CaseCard['status'], string> = {
  waiting_match: '수락 대기',
  matched: '진행 중',
  done: '완료',
}

// 용어는 CLAUDE.md 기준
export const SERVICE_LABEL: Record<ServiceId, string> = {
  companion: '말동무',
  welfare_guide: '공식 복지서비스 안내',
  digital: '디지털 도움',
  escort: '병원동행',
}
