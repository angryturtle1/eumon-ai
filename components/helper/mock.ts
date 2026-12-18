import type { CaseCard } from '@/lib/types'

// 가상 데이터만. 이름·연락처·주소 없음.
const cases: CaseCard[] = [
  {
    conversationId: 'mock-c-001',
    serviceId: 'companion',
    needSummary:
      '며칠째 대화할 사람이 없어 하루 종일 텔레비전만 보고 계십니다.\n가볍게 안부를 나눌 말동무를 원하십니다.',
    topicCards: [
      { topic: '좋아하시는 TV 프로그램', opener: '요즘 재미있게 보시는 프로그램이 있으세요?' },
      { topic: '옛날 동네 이야기', opener: '예전에 사시던 동네는 어떤 곳이었어요?', avoid: '가족 갈등을 먼저 묻지 않기' },
      { topic: '좋아하는 음식', opener: '제철에 꼭 드시는 음식이 있으세요?' },
      { topic: '오늘 날씨와 산책', opener: '오늘은 바람 쐬러 나가 보셨어요?' },
    ],
    status: 'waiting_match',
  },
  {
    conversationId: 'mock-c-002',
    serviceId: 'companion',
    needSummary: '최근 식사를 자주 거르고 말벗이 필요하다고 하십니다.',
    topicCards: [
      { topic: '오늘 드신 식사', opener: '오늘 맛있게 드신 게 있으세요?' },
      { topic: '취미', opener: '요즘 손에 잡으시는 소일거리가 있으세요?' },
      { topic: '계절 이야기', opener: '이맘때 생각나는 추억이 있으세요?' },
    ],
    status: 'waiting_match',
  },
]

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms))

export async function mockListCases(): Promise<CaseCard[]> {
  await delay()
  return cases.map((c) => ({ ...c }))
}

export async function mockSetCaseStatus(id: string, status: CaseCard['status']): Promise<CaseCard> {
  await delay()
  const c = cases.find((x) => x.conversationId === id)
  if (!c) throw new Error('접수 건을 찾지 못했어요.')
  c.status = status
  return { ...c }
}

// 어르신 mock 대화가 끝나면 도움자 목록에 접수 건이 생기게 한다.
export function mockAddCase(card: CaseCard) {
  cases.unshift(card)
}
