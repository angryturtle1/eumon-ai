import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Header } from '@/components/Header'
import { CaseDetail } from '@/features/helper/components/CaseDetail'
import { CaseList } from '@/features/helper/components/CaseList'
import { CrisisReport } from '@/features/helper/components/CrisisReport'
import { useCases } from '@/features/helper/hooks/useCases'

// /helper = 목록, /helper/:caseId = 상세 (뒤로가기로 목록에 돌아온다)
export default function HelperPage() {
  const { caseId } = useParams()
  const { cases, busy, error, accept, complete } = useCases()
  const [crisisOpen, setCrisisOpen] = useState(false)

  const current = caseId ? cases?.find((c) => c.conversationId === caseId) : undefined

  return (
    <>
      <Header title="이음ON 도움자" />
      <main className="page">
        {error && <p className="error" role="alert">{error}</p>}

        {cases === null ? (
          <p className="lead" aria-live="polite">접수 목록을 불러오는 중…</p>
        ) : !caseId ? (
          <section className="stack">
            <h1>접수된 요청</h1>
            <p className="hint">이름과 연락처는 보이지 않아요. 필요한 도움 요약과 대화 주제만 확인하세요.</p>
            <CaseList cases={cases} />
          </section>
        ) : current ? (
          <CaseDetail
            card={current}
            busy={busy}
            onAccept={() => accept(current.conversationId)}
            onComplete={() => complete(current.conversationId)}
            onCrisis={() => setCrisisOpen(true)}
          />
        ) : (
          <section className="stack">
            <h1>요청을 찾지 못했어요</h1>
            <p>이미 처리되었거나 주소가 바뀌었을 수 있어요. 목록에서 다시 골라 주세요.</p>
            <Link to="/helper" className="btn btn--primary btn--block">목록으로 가기</Link>
          </section>
        )}

        <CrisisReport open={crisisOpen} onClose={() => setCrisisOpen(false)} />
      </main>
    </>
  )
}
