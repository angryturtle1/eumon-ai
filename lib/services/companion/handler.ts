import type { HandleInput, ServiceOutcome } from '@/lib/types';
import { COMPANION_MESSAGE, FALLBACK_TOPIC_CARDS } from '../mock';

// 말동무: 접수 후 비동기 매칭. 연결 시간·날짜는 약속하지 않음.
// 어떤 경우에도 throw하지 않음 (입력을 읽지 않고 고정값만 반환).
export async function handle(input: HandleInput): Promise<ServiceOutcome> {
  void input; // TODO: 주제 카드 LLM 생성 시 analysis/transcript 사용
  return {
    serviceId: 'companion',
    mode: 'async',
    status: 'waiting_match',
    elderMessage: COMPANION_MESSAGE,
    topicCards: FALLBACK_TOPIC_CARDS.map((c) => ({ ...c })),
  };
}
