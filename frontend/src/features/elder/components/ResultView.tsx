import type { ConversationRecord } from '@/types'
import { CrisisCard } from './CrisisCard'

const BLOCKED_NOTICE =
  '혼자 견디지 않으셔도 돼요. 지금 바로 109나 119에 전화하실 수 있어요. 이 이야기는 운영팀에도 알렸어요.'

// ServiceOutcome 필드만으로 그린다 (서비스별 화면 없음). 위험도·분석·요약은 보여 주지 않는다.
export function ResultView({ record, onAgain }: { record: ConversationRecord; onAgain: () => void }) {
  const blocked = record.status === 'blocked'

  return (
    <section className="stack">
      <h1>이야기 들려주셔서 고맙습니다</h1>

      {blocked ? (
        <CrisisCard notice={BLOCKED_NOTICE} />
      ) : record.outcomes.length === 0 ? (
        <p className="lead">오늘은 따로 이어 드릴 일은 없어요. 또 이야기하고 싶으실 때 언제든 오세요.</p>
      ) : (
        record.outcomes.map((o, i) => (
          <article key={`${o.serviceId}-${i}`} className="card">
            {/* elderMessage에 "접수" 안내가 없을 때만 배지로 보충 */}
            {o.status === 'waiting_match' && !o.elderMessage.includes('접수') && (
              <span className="badge">접수했어요</span>
            )}
            <p className="lead">{o.elderMessage}</p>

            {o.notice && <p className="notice">{o.notice}</p>}

            {o.services?.map((s) => (
              <div key={s.id} className="svc">
                <h2>{s.name}</h2>
                <dl>
                  <dt>운영 기관</dt>
                  <dd>{s.provider}</dd>
                  <dt>대상</dt>
                  <dd>{s.target}</dd>
                  <dt>자격 조건</dt>
                  <dd>{s.eligibility}</dd>
                  <dt>문의처</dt>
                  <dd>{s.contact}</dd>
                  <dt>지역</dt>
                  <dd>{s.region}</dd>
                </dl>
                {s.url && (
                  <a className="btn btn--ghost" href={s.url} target="_blank" rel="noreferrer">
                    {s.name} 자세히 보기<span className="sr-only"> (새 창)</span>
                  </a>
                )}
              </div>
            ))}

            {o.fallback && <p className="notice">{o.fallback}</p>}
          </article>
        ))
      )}

      <button type="button" className="btn btn--primary btn--block" onClick={onAgain}>
        처음으로
      </button>
    </section>
  )
}
