import { useEffect, useRef } from 'react'
import { AlertIcon, PhoneIcon } from './icons'

// 번호는 docs/03 기준: 109 자살예방 상담, 119 응급, 112 범죄·위협.
const LINES = [
  { tel: '109', label: '109 자살예방 상담' },
  { tel: '119', label: '119 응급' },
  { tel: '112', label: '112 범죄·위협' },
]

/** 안내문에 112가 있을 때만 112 버튼을 보인다. */
function linesFor(notice: string) {
  return LINES.filter((l) => l.tel !== '112' || notice.includes('112'))
}

/** 전화 버튼 묶음. row면 한 줄로(입력창 위 고정 영역용). */
export function CrisisCalls({ notice, row = false }: { notice: string; row?: boolean }) {
  return (
    <div className={row ? 'calls calls--row' : 'calls'}>
      {linesFor(notice).map((l) => (
        <a key={l.tel} className="btn btn--danger" href={`tel:${l.tel}`}>
          <PhoneIcon /> {row ? l.tel : `${l.label} 전화하기`}
          {row && <span className="sr-only"> 전화하기</span>}
        </a>
      ))}
    </div>
  )
}

/** 대화 위에 즉시 보여 주는 위기 안내. 나타나면 이 카드로 포커스를 옮겨 바로 보이게 한다. */
export function CrisisCard({ notice }: { notice: string }) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [notice])

  return (
    <section className="crisis" role="alert" aria-labelledby="crisis-title">
      <h2 id="crisis-title" ref={titleRef} tabIndex={-1}>
        <AlertIcon /> 지금 바로 도움을 받으실 수 있어요
      </h2>
      <p>{notice}</p>
      <CrisisCalls notice={notice} />
    </section>
  )
}
