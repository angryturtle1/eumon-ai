import Link from 'next/link'
import type { CaseCard } from '@/lib/types'
import { SERVICE_LABEL, STATUS_LABEL } from './labels'
import { ChevronRight } from '@/components/elder/icons'

export function CaseList({ cases }: { cases: CaseCard[] }) {
  if (cases.length === 0) return null // 빈 화면 카드는 HelperApp이 탭별로 보여 준다
  return (
    <ul className="list">
      {cases.map((c) => (
        <li key={c.conversationId}>
          <Link className="listitem" href={`/helper/${encodeURIComponent(c.conversationId)}`}>
            <span className="listitem__main">
              <span className="listitem__top">
                <span>{SERVICE_LABEL[c.serviceId]} 요청</span>
                <span className="badge">{STATUS_LABEL[c.status]}</span>
              </span>
              <span className="listitem__body">{c.needSummary.split('\n')[0]}</span>
            </span>
            <ChevronRight className="listitem__chev" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
