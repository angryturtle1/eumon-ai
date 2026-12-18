import type { ChatTurn, ConversationRecord, ServiceOutcome } from '@/lib/types'
import type { TurnResponse } from './api'
import { mockAddCase } from '@/components/helper/mock'

// 가상 대화만. docs/04 데모 D1(말동무) / D3(차단) / D4(복지 안내)를 흉내 낸다.
const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms))

const store = new Map<string, ConversationRecord & { crisis?: boolean }>()
let seq = 0

export async function mockRedeem(code: string) {
  await delay(300)
  if (!code.trim()) throw new Error('초대코드를 입력해 주세요.')
  return { elderId: 'mock-elder-1', displayName: '어르신' }
}

export async function mockStart(
  elderId: string,
  consents: { processing: boolean; share: boolean },
): Promise<ConversationRecord> {
  await delay(300)
  const rec: ConversationRecord = {
    id: `mock-conv-${++seq}`,
    elderId,
    createdAt: new Date().toISOString(),
    consents,
    transcript: [],
    clarifyCount: 0,
    outcomes: [],
    status: 'active',
  }
  store.set(rec.id, rec)
  return rec
}

const CRISIS_WORDS = ['죽고', '죽을', '사라지고 싶', '목숨']

export async function mockTurn(id: string, utterance: string): Promise<TurnResponse> {
  await delay()
  const rec = store.get(id)
  if (!rec) throw new Error('대화를 찾지 못했어요.')
  rec.transcript.push({ role: 'elder', text: utterance })

  let res: TurnResponse
  if (CRISIS_WORDS.some((w) => utterance.includes(w))) {
    rec.crisis = true
    res = {
      reply: '많이 힘드셨군요. 지금 혼자 견디지 않으셔도 돼요.',
      isClarify: false,
      crisisNotice:
        '지금 많이 힘드시군요. 혼자가 아니에요. 지금 바로 109(자살예방 상담전화)나 119에 전화하실 수 있어요. 이 이야기는 운영팀에도 알렸어요.',
    }
  } else if (rec.clarifyCount === 0 && rec.transcript.length <= 1) {
    rec.clarifyCount++
    res = { reply: '그러셨군요. 그런 날이 며칠째 이어지고 계세요?', isClarify: true }
  } else {
    res = { reply: '말씀해 주셔서 고마워요. 더 들려주실 이야기가 있으세요?', isClarify: false }
  }
  rec.transcript.push({ role: 'ai', text: res.reply })
  return res
}

function outcomesFor(transcript: ChatTurn[]): ServiceOutcome[] {
  const text = transcript.filter((t) => t.role === 'elder').map((t) => t.text).join(' ')
  if (/연금|복지|지원금/.test(text)) {
    return [
      {
        serviceId: 'welfare_guide',
        mode: 'instant',
        status: 'answered',
        elderMessage: '말씀하신 내용과 관련된 제도를 찾아봤어요.',
        notice: '대상인지 확인해 볼 서비스입니다. 자격 조건과 문의처를 함께 확인하세요.',
        services: [
          {
            id: 'mock-w1',
            name: '기초연금 (예시)',
            provider: '보건복지부',
            target: '만 65세 이상 어르신',
            eligibility: '소득·재산 기준에 따라 대상이 달라요.',
            contact: '129 (보건복지상담센터)',
            region: '전국',
          },
        ],
      },
    ]
  }
  if (/말할 사람|외로|혼자|텔레비전|심심/.test(text)) {
    return [
      {
        serviceId: 'companion',
        mode: 'async',
        status: 'waiting_match',
        elderMessage: '접수했어요. 연결되면 알려 드릴게요.',
      },
    ]
  }
  return []
}

export async function mockEnd(id: string): Promise<ConversationRecord> {
  await delay(900)
  const rec = store.get(id)
  if (!rec) throw new Error('대화를 찾지 못했어요.')
  rec.endedAt = new Date().toISOString()
  if (rec.crisis) {
    rec.status = 'blocked'
    rec.outcomes = []
  } else {
    rec.outcomes = outcomesFor(rec.transcript)
    const waiting = rec.outcomes.some((o) => o.status === 'waiting_match')
    rec.status = waiting ? 'waiting_match' : 'done'
    if (waiting) {
      mockAddCase({
        conversationId: rec.id,
        serviceId: 'companion',
        needSummary: '대화할 사람이 없어 외로움을 느끼고 계십니다. 가벼운 안부 대화를 원하십니다.',
        topicCards: [
          { topic: '요즘 하루 일과', opener: '요즘 하루는 어떻게 보내세요?' },
          { topic: '좋아하시는 음악', opener: '즐겨 들으시던 노래가 있으세요?' },
          { topic: '옛 추억', opener: '젊으셨을 때 가장 기억에 남는 일이 있으세요?', avoid: '가족 갈등 먼저 묻기' },
        ],
        status: 'waiting_match',
      })
    }
  }
  return { ...rec }
}
