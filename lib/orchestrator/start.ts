// POST /api/conversations, POST /api/invite/redeem 의 본체
import { db } from '@/lib/db';
import type { ConversationRecord } from '@/lib/types';
import { HttpError } from './errors';

export async function redeem(code: unknown) {
  if (typeof code !== 'string' || !code.trim()) throw new HttpError(400, '초대코드를 입력해 주세요.');
  const res = await db().redeemInvite(code);
  if (!res) throw new HttpError(404, '초대코드를 확인해 주세요. 협력 복지관에서 받은 코드를 입력해 주세요.');
  return res;
}

export async function startConversation(elderId: unknown, consents: unknown): Promise<ConversationRecord> {
  if (typeof elderId !== 'string' || !elderId) throw new HttpError(400, 'elderId가 필요해요.');
  const c = (consents ?? {}) as Partial<ConversationRecord['consents']>;
  // 동의 2종(음성·민감정보 처리 / 기관 제공)이 모두 true일 때만 시작
  if (c.processing !== true || c.share !== true) {
    throw new HttpError(400, '두 가지 동의를 모두 해 주셔야 대화를 시작할 수 있어요.');
  }
  return db().createConversation(elderId, { processing: true, share: true });
}
