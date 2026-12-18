import type { HandleInput, ServiceOutcome, TopicCard } from '@/lib/types';

// 연결 시간·날짜 약속 문구 추가 금지
export const COMPANION_MESSAGE =
  '이야기해 주셔서 고마워요. 이야기 나눌 분을 찾도록 접수했어요. 연결되면 알려 드릴게요.';

// LLM 실패 시 폴백. 정치·종교·돈·건강 진단 주제 금지.
export const FALLBACK_TOPIC_CARDS: TopicCard[] = [
  {
    topic: '요즘 날씨와 계절',
    opener: '요즘 날씨가 많이 바뀌었는데, 어떻게 지내세요?',
    avoid: '건강 상태를 캐묻는 말',
  },
  {
    topic: '젊었을 때 이야기',
    opener: '젊으셨을 때 즐겨 가시던 곳이 있으셨어요?',
    avoid: '가족 관계를 꼬치꼬치 묻는 말',
  },
  {
    topic: '좋아하는 음식',
    opener: '요즘 맛있게 드신 음식이 있으세요?',
    avoid: '식사를 거르는지 따지는 말',
  },
];

export function mockHandle(input: HandleInput): ServiceOutcome {
  return {
    serviceId: input.serviceId,
    mode: 'async',
    status: 'waiting_match',
    elderMessage: COMPANION_MESSAGE,
    topicCards: FALLBACK_TOPIC_CARDS,
  };
}