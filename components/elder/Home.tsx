import Link from 'next/link'
import { ApplyFontScale } from './ApplyFontScale'
import { EumonMark } from './icons'
import { PretendardFont } from './PretendardFont'

// 첫 화면. 가운데에 어르신의 할 일 하나('이야기 시작하기').
// 도움자·운영자 입구는 구분선 아래 보조 링크로 따로 둔다.
export function Home() {
  return (
    <div className="eumon">
      <PretendardFont />
      <ApplyFontScale />
      <main className="page home">
        <section className="home__hero">
          <EumonMark size={88} />
          <h1 className="home__title" translate="no">EUMEON 다 이음 & Beyond</h1>
          <p className="lead home__lead">AI와 편하게 이야기하세요. 도움이 필요하면 알맞은 곳으로 이어 드려요.</p>
        </section>

        <Link href="/elder" className="btn btn--primary btn--block">
          이야기 시작하기
        </Link>

        <hr className="home__divider" />

        <nav className="home__staff" aria-label="도움자·운영자 입구">
          <span className="home__staff-label">도움자·운영자이신가요?</span>
          <div className="home__staff-links">
            <Link href="/helper" className="btn btn--plain">도움자로 들어가기</Link>
            <Link href="/operator" className="btn btn--plain">운영자로 들어가기</Link>
          </div>
        </nav>

        <p className="home__foot">초대코드는 협력 복지관이 발급해 드려요. 시연에는 가상 인물과 가상 대화만 써요.</p>
      </main>
    </div>
  )
}
