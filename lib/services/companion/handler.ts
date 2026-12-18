import type { ChatTurn, HandleInput, ServiceOutcome, TopicCard } from '@/lib/types';
import { callLLM, parseJsonLoose } from '@/lib/engine/llm';
import { COMPANION_MESSAGE, FALLBACK_TOPIC_CARDS } from '../mock';

// 말동무: 접수 후 비동기 매칭. 연결 시간·날짜는 약속하지 않음.
// 어떤 경우에도 throw하지 않음. 주제 카드는 LLM 1회, 실패·형식 불일치면 폴백 카드.

const MAX_TURNS = 10; // 크레딧 절약: 어르신 발화 최근 10개만
const MAX_CHARS = 1500;
const MAX_FIELD = 80;

// 정치·종교·돈·건강 진단 유도 금지. 걸리는 카드는 버림.
const BANNED = ['정치', '선거', '대통령', '정당', '종교', '교회', '성당', '신앙', '돈이', '돈을', '돈은', '돈 문제', '빚', '대출', '투자', '재산', '진단', '병명', '약 복용'];

const SYSTEM = `너는 어르신과 이야기할 말동무 봉사자를 돕는 도우미다.
어르신의 필요 요약과 발화를 보고, 봉사자가 첫 통화에서 쓸 대화 주제 카드를 3~5개 만든다.
규칙:
- 정치, 종교, 돈, 건강 진단 이야기를 유도하지 않는다.
- 이름, 연락처, 주소 같은 개인정보를 쓰지 않는다.
- opener는 존댓말로 부드럽게 묻는 한 문장.
- avoid는 봉사자가 피해야 할 말 한 줄.
JSON만 출력: {"cards":[{"topic":"","opener":"","avoid":""}]}`;

function buildUser(input: HandleInput): string {
  const need = input.analysis?.needSummary ?? '';
  const elderLines = (input.transcript ?? [])
    .filter((t: ChatTurn) => t?.role === 'elder' && typeof t.text === 'string')
    .slice(-MAX_TURNS)
    .map((t) => `- ${t.text}`)
    .join('\n')
    .slice(-MAX_CHARS);
  return `필요 요약:\n${need}\n\n어르신 발화:\n${elderLines}`;
}

function clean(v: unknown): string {
  return typeof v === 'string' ? v.trim().slice(0, MAX_FIELD) : '';
}

function isBanned(card: TopicCard): boolean {
  const text = `${card.topic} ${card.opener}`;
  return BANNED.some((w) => text.includes(w));
}

/** LLM 출력 검증. 3~5개를 못 만들면 null. */
export function toTopicCards(data: unknown): TopicCard[] | null {
  const list = Array.isArray(data)
    ? data
    : Array.isArray((data as { cards?: unknown })?.cards)
      ? (data as { cards: unknown[] }).cards
      : null;
  if (!list) return null;

  const cards: TopicCard[] = [];
  for (const item of list) {
    const o = (item ?? {}) as Record<string, unknown>;
    const topic = clean(o.topic);
    const opener = clean(o.opener);
    if (!topic || !opener) continue;
    const avoid = clean(o.avoid);
    const card: TopicCard = avoid ? { topic, opener, avoid } : { topic, opener };
    if (!isBanned(card)) cards.push(card);
    if (cards.length === 5) break;
  }
  return cards.length >= 3 ? cards : null;
}

function fallback(): TopicCard[] {
  return FALLBACK_TOPIC_CARDS.map((c) => ({ ...c }));
}

async function makeTopicCards(input: HandleInput): Promise<TopicCard[]> {
  try {
    const raw = await callLLM({ system: SYSTEM, user: buildUser(input), json: true });
    return toTopicCards(parseJsonLoose(raw)) ?? fallback();
  } catch {
    return fallback();
  }
}

export async function handle(input: HandleInput): Promise<ServiceOutcome> {
  let topicCards: TopicCard[];
  try {
    topicCards = await makeTopicCards(input);
  } catch {
    topicCards = fallback();
  }
  return {
    serviceId: 'companion',
    mode: 'async',
    status: 'waiting_match',
    elderMessage: COMPANION_MESSAGE,
    topicCards,
  };
}
