import { Link } from 'react-router-dom'
import type { CaseCard } from '@/types'
import { SERVICE_LABEL, STATUS_LABEL } from '../labels'

export function CaseList({ cases }: { cases: CaseCard[] }) {
  if (cases.length === 0) return <p className="lead">지금 접수된 건이 없어요. 새 건이 들어오면 여기에 보여요.</p>
  return (
    <ul className="list">
      {cases.map((c) => (
        <li key={c.conversationId}>
          <Link className="listitem" to={`/helper/${encodeURIComponent(c.conversationId)}`}>
            <span className="listitem__top">
              <strong>{SERVICE_LABEL[c.serviceId]} 요청</strong>
              <span className="badge">{STATUS_LABEL[c.status]}</span>
            </span>
            <span className="listitem__body">{c.needSummary.split('\n')[0]}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
