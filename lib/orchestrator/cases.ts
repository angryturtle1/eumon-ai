// 도움자 API의 본체. CaseCard에는 이름·연락처·주소가 없음
import { db, type CaseStatus } from '@/lib/db';
import type { CaseCard } from '@/lib/types';
import { HttpError } from './errors';

const CASE_STATUSES: CaseStatus[] = ['waiting_match', 'matched', 'done'];

export function parseCaseStatus(value: string | null): CaseStatus {
  if (!value) return 'waiting_match';
  if ((CASE_STATUSES as string[]).includes(value)) return value as CaseStatus;
  throw new HttpError(400, `status는 ${CASE_STATUSES.join(', ')} 중 하나예요.`);
}

export async function acceptCase(conversationId: string, helperId: string | null = null): Promise<CaseCard> {
  const store = db();
  const card = await store.getCase(conversationId);
  if (!card) throw new HttpError(404, '접수 건을 찾을 수 없어요.');
  if (card.status !== 'waiting_match') throw new HttpError(409, '이미 다른 도움자가 맡은 건이에요.');
  const updated = (await store.setCaseStatus(conversationId, 'matched', helperId))!;
  await store.setStatus(conversationId, 'matched');
  await store.logAction(helperId, 'case:accept', conversationId);
  return updated;
}

export async function completeCase(conversationId: string, helperId: string | null = null): Promise<CaseCard> {
  const store = db();
  const card = await store.getCase(conversationId);
  if (!card) throw new HttpError(404, '접수 건을 찾을 수 없어요.');
  if (card.status !== 'matched') throw new HttpError(409, '수락한 건만 완료할 수 있어요.');
  const updated = (await store.setCaseStatus(conversationId, 'done', helperId))!;
  await store.setStatus(conversationId, 'done');
  await store.logAction(helperId, 'case:complete', conversationId);
  return updated;
}
