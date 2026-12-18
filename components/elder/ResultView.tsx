import type { ElderRecord } from './api'
import { CrisisCard } from './CrisisCard'
import { ChatIcon, InboxIcon } from './icons'

const BLOCKED_NOTICE =
  '혼자 견디지 않으셔도 돼요. 지금 바로 109나 119에 전화하실 수 있어요. 이 이야기는 운영팀에도 알렸어요.'
// 담당자 확인 대기(pending_review)인데 서비스 결과가 없을 때. 이유(위험도)는 말하지 않고, 시간도 약속하지 않는다.
const REVIEW_NOTICE = '말씀해 주신 내용은 담당자가 확인할게요. 접수했어요, 연결되면 알려 드릴게요.'

// ServiceOutcome 필드만으로 그린다 (서비스별 화면 없음). 위험도·분석·요약은 보여 주지 않는다.
export function ResultView({ record, onAgain }: { record: ElderRecord; onAgain: () => void }) {
  const blocked = record.status === 'blocked'
  const inReview = record.status === 'pending_review' || record.status === 'linked'

  return (
    <section className="stack">
      <h1>이야기 들려주셔서 고맙습니다</h1>

      {blocked ? (
        <CrisisCard notice={BLOCKED_NOTICE} />
      ) : record.outcomes.length === 0 && inReview ? (
        <div className="empty">
          <span className="empty__icon"><InboxIcon /></span>
          <p className="lead">{REVIEW_NOTICE}</p>
        </div>
      ) : record.outcomes.length === 0 ? (
        <div className="empty">
          <span className="empty__icon"><ChatIcon /></span>
          <p className="lead">오늘은 따로 이어 드릴 일은 없어요. 또 이야기하고 싶으실 때 언제든 오세요.</p>
        </div>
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
                  <a className="btn btn--secondary" href={s.url} target="_blank" rel="noreferrer">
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
