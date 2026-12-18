// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
import { connection } from 'next/server';
import { db } from '@/lib/db';
import type { AlertStatus } from '@/lib/types';
import { HttpError, toErrorResponse } from '@/lib/orchestrator/errors';

const STATUSES: AlertStatus[] = ['open', 'linked', 'dismissed', 'watching'];

export async function GET(req: Request) {
  await connection();   // 요청마다 실행 (빌드 때 미리 만들지 않음). try 밖에 둬야 함
  try {
    const status = new URL(req.url).searchParams.get('status');
    if (status && !(STATUSES as string[]).includes(status)) {
      throw new HttpError(400, `status는 ${STATUSES.join(', ')} 중 하나예요.`);
    }
    await db().purgeExpiredAlerts();   // 30일 지난 근거 발화는 목록을 볼 때마다 정리
    return Response.json(await db().listAlerts({ status: (status as AlertStatus) ?? undefined }));
  } catch (e) {
    return toErrorResponse(e);
  }
}
