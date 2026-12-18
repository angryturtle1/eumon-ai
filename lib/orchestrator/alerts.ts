// PATCH /api/alerts/:id 의 본체. 운영자 조치 3개: 연계 / 오탐 종료 / 지켜보기
import { db } from '@/lib/db';
import type { AlertItem } from '@/lib/types';
import { runWithConversation, summarize } from './deps';
import { HttpError } from './errors';

export type AlertAction = NonNullable<AlertItem['action']>;
export const ALERT_ACTIONS: AlertAction[] = ['link', 'false_positive', 'watch'];

// 데모용 담당 기관 문자열. 실제 기관과 연동하지 않음 (전달됨 상태만 표시)
export const DEFAULT_AGENCY = '정신건강복지센터';

export async function resolveAlert(alertId: string, action: AlertAction, actorId: string | null = null): Promise<AlertItem> {
  const store = db();
  const alert = await store.getAlert(alertId);
  if (!alert) throw new HttpError(404, '경보를 찾을 수 없어요 (만료되었을 수 있어요).');
  if (alert.status === 'linked' || alert.status === 'dismissed') throw new HttpError(409, '이미 처리한 경보예요.');

  let updated: AlertItem;
  if (action === 'link') {
    // 연계는 운영자가 누를 때만. 이때 처음으로 요약 파일을 만듦
    const conv = await store.getConversation(alert.conversationId);
    if (!conv?.analysis) throw new HttpError(409, '분석이 끝나지 않은 대화라 연계할 수 없어요.');
    const analysis = conv.analysis;
    const summary = await runWithConversation(conv.id, () => summarize({ transcript: conv.transcript, analysis }));
    await store.saveReferral(conv.id, DEFAULT_AGENCY, summary);
    await store.setStatus(conv.id, 'linked');
    updated = await store.updateAlert(alertId, { status: 'linked', action, resolvedAt: new Date().toISOString() });
  } else if (action === 'false_positive') {
    updated = await store.updateAlert(alertId, { status: 'dismissed', action, resolvedAt: new Date().toISOString() });
  } else {
    updated = await store.updateAlert(alertId, { status: 'watching', action });
  }

  await store.logAction(actorId, `alert:${action}`, alertId);
  return updated;
}
