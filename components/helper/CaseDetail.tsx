import { useState } from 'react'
import Link from 'next/link'
import { ConfirmDialog } from '@/components/elder/ConfirmDialog'
import type { CaseCard } from '@/lib/types'
import { SERVICE_LABEL, STATUS_LABEL } from './labels'
import { AlertIcon, ChevronLeft } from '@/components/elder/icons'

interface Props {
  card: CaseCard
  busy: boolean
  onAccept: () => void
  onComplete: () => void
  onCrisis: () => void
}

// 이름·연락처·주소 필드 없음. 필요 요약과 주제 카드만.
export function CaseDetail({ card, busy, onAccept, onComplete, onCrisis }: Props) {
  const [confirmDone, setConfirmDone] = useState(false)

  return (
    <section className="stack">
      <Link href="/helper" className="btn btn--link">
        <ChevronLeft /> 목록으로
      </Link>
      <div className="row-between">
        <h1>{SERVICE_LABEL[card.serviceId]} 요청</h1>
        <span className="badge">{STATUS_LABEL[card.status]}</span>
      </div>

      <article className="card">
        <h2>필요한 도움</h2>
        <p className="pre">{card.needSummary}</p>
      </article>

      <article className="card">
        <h2>대화 주제 카드</h2>
        {card.topicCards.length === 0 ? (
          <p className="hint">아직 제안된 주제가 없어요.</p>
        ) : (
          <ul className="topics">
            {card.topicCards.map((t) => (
              <li key={t.topic}>
                <strong>{t.topic}</strong>
                <p>“{t.opener}”</p>
                {t.avoid && <p className="avoid">피할 이야기: {t.avoid}</p>}
              </li>
            ))}
          </ul>
        )}
      </article>

      {card.status === 'waiting_match' && (
        <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={onAccept}>
          {busy ? '처리하는 중…' : '이 요청 수락하기'}
        </button>
      )}
      {card.status === 'matched' && (
        <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={() => setConfirmDone(true)}>
          {busy ? '처리하는 중…' : '활동 완료하기'}
        </button>
      )}
      {card.status === 'done' && <p className="notice">완료된 활동이에요. 수고하셨어요.</p>}

      <button type="button" className="btn btn--danger btn--block" onClick={onCrisis}>
        <AlertIcon /> 위기 신고
      </button>

      <ConfirmDialog
        open={confirmDone}
        title="활동을 완료할까요?"
        body="완료하면 이 요청은 목록에서 '완료'로 바뀌어요."
        cancelLabel="아직 아니에요"
        confirmLabel="완료하기"
        onCancel={() => setConfirmDone(false)}
        onConfirm={() => {
          setConfirmDone(false)
          onComplete()
        }}
      />
    </section>
  )
}
