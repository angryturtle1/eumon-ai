import Link from 'next/link'
import { ApplyFontScale } from './ApplyFontScale'
import { ChevronRight, EumonMark } from './icons'

// 첫 화면. 어르신의 할 일은 '이야기 시작하기' 하나. 도움자·운영자 입구는 아래에 따로 묶어 둔다.
export function Home() {
  return (
    <div className="eumon">
      <ApplyFontScale />
      <main className="page stack home">
        <section className="home__hero">
          <EumonMark />
          <h1 className="home__title" translate="no">이음ON</h1>
          <p className="lead">AI와 편하게 이야기하세요. 도움이 필요하면 알맞은 곳으로 이어 드려요.</p>
        </section>

        <Link href="/elder" className="btn btn--primary btn--block">
          이야기 시작하기
        </Link>

        <section className="home__staff" aria-labelledby="staff-title">
          <h2 id="staff-title" className="list-title">도움자·운영자</h2>
          <ul className="list">
            <li>
              <Link className="listitem" href="/helper">
                <span className="listitem__main">
                  <span className="listitem__top">도움자로 들어가기</span>
                  <span className="listitem__body">접수된 요청을 보고 수락해요</span>
                </span>
                <ChevronRight className="listitem__chev" />
              </Link>
            </li>
            <li>
              <Link className="listitem" href="/operator">
                <span className="listitem__main">
                  <span className="listitem__top">운영자로 들어가기</span>
                  <span className="listitem__body">경보를 확인하고 담당 기관에 전달해요</span>
                </span>
                <ChevronRight className="listitem__chev" />
              </Link>
            </li>
          </ul>
        </section>

        <p className="home__foot">초대코드는 협력 복지관이 발급해 드려요. 시연에는 가상 인물과 가상 대화만 써요.</p>
      </main>
    </div>
  )
}
