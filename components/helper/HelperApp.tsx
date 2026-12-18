'use client'

import Link from 'next/link'
import { use, useId, useState } from 'react'
import { browser } from 'react-dom'
import { useApplyFontScale } from '@/components/elder/fontScale'
import { Header } from '@/components/elder/Header'
import { CheckCircleIcon, InboxIcon, SearchIcon } from '@/components/elder/icons'
import type { CaseCard } from '@/lib/types'
import { CaseDetail } from './CaseDetail'
import { CaseList } from './CaseList'
import { CrisisReport } from './CrisisReport'
import { STATUS_LABEL } from './labels'
import { useCases } from './useCases'

type Tab = CaseCard['status']
const TABS: Tab[] = ['waiting_match', 'matched', 'done']
const TAB_KEY = 'eumon.helperTab'

const EMPTY: Record<Tab, { icon: typeof InboxIcon; title: string; body: string }> = {
  waiting_match: { icon: InboxIcon, title: '수락을 기다리는 요청이 없어요', body: '어르신 요청이 접수되면 여기에 보여요.' },
  matched: { icon: InboxIcon, title: '진행 중인 활동이 없어요', body: "'수락 대기'에서 요청을 골라 수락해 주세요." },
  done: { icon: CheckCircleIcon, title: '이번에 완료한 활동이 없어요', body: '활동을 완료하면 여기에 모여요.' },
}

function savedTab(): Tab {
  try {
    const v = sessionStorage.getItem(TAB_KEY) as Tab | null
    return v && TABS.includes(v) ? v : 'waiting_match'
  } catch {
    return 'waiting_match'
  }
}

/** /helper = 탭 목록, /helper/[id] = 상세 (뒤로가기로 목록에 돌아온다). 이름·연락처는 다루지 않는다. */
export function HelperApp({ caseId }: { caseId?: string }) {
  use(browser('글자 크기 설정과 마지막 탭이 이 기기 저장소에 있다.'))
  useApplyFontScale()
  const { cases, busy, error, accept, complete } = useCases()
  const [crisisOpen, setCrisisOpen] = useState(false)
  const [tab, setTab] = useState<Tab>(savedTab)
  const tabsId = useId()

  const chooseTab = (t: Tab) => {
    setTab(t)
    try {
      sessionStorage.setItem(TAB_KEY, t)
    } catch {
      /* 저장 실패해도 동작에는 지장 없음 */
    }
  }

  const current = caseId ? cases?.find((c) => c.conversationId === caseId) : undefined
  const shown = cases?.filter((c) => c.status === tab) ?? []
  const Empty = EMPTY[tab]

  return (
    <>
      <Header title="EUMEON 다 이음 & Beyond 도움자" homeLink />
      <main className="page stack">
        {error && <p className="error" role="alert">{error}</p>}

        {cases === null ? (
          <p className="lead" aria-live="polite">접수 목록을 불러오는 중…</p>
        ) : !caseId ? (
          <>
            <h1>접수된 요청</h1>
            <p className="hint">이름과 연락처는 보이지 않아요. 필요한 도움 요약과 대화 주제만 확인하세요.</p>

            <div className="seg" role="tablist" aria-label="요청 상태">
              {TABS.map((t) => {
                const n = cases.filter((c) => c.status === t).length
                return (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    id={`${tabsId}-${t}`}
                    className="btn"
                    aria-selected={tab === t}
                    aria-controls={`${tabsId}-panel`}
                    onClick={() => chooseTab(t)}
                  >
                    {STATUS_LABEL[t]} <span className="seg__count" aria-label={`${n}건`}>{n}</span>
                  </button>
                )
              })}
            </div>

            <div role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${tab}`}>
              {shown.length > 0 ? (
                <CaseList cases={shown} />
              ) : (
                <div className="empty">
                  <span className="empty__icon"><Empty.icon /></span>
                  <p className="empty__title">{Empty.title}</p>
                  <p className="empty__body">{Empty.body}</p>
                </div>
              )}
            </div>
          </>
        ) : current ? (
          <CaseDetail
            card={current}
            busy={busy}
            onAccept={() => accept(current.conversationId)}
            onComplete={() => complete(current.conversationId)}
            onCrisis={() => setCrisisOpen(true)}
          />
        ) : (
          <div className="empty">
            <span className="empty__icon"><SearchIcon /></span>
            <h1 className="empty__title">요청을 찾지 못했어요</h1>
            <p className="empty__body">이미 처리되었거나 주소가 바뀌었을 수 있어요. 목록에서 다시 골라 주세요.</p>
            <Link href="/helper" className="btn btn--primary btn--block">목록으로 가기</Link>
          </div>
        )}

        <CrisisReport open={crisisOpen} onClose={() => setCrisisOpen(false)} />
      </main>
    </>
  )
}
