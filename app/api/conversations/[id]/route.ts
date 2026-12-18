// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
import { connection } from 'next/server';
import { db } from '@/lib/db';
import { HttpError, toErrorResponse } from '@/lib/orchestrator/errors';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();   // 요청마다 실행 (빌드 때 미리 만들지 않음). try 밖에 둬야 함
  try {
    const conv = await db().getConversation((await params).id);
    if (!conv) throw new HttpError(404, '대화를 찾을 수 없어요.');
    return Response.json(conv);
  } catch (e) {
    return toErrorResponse(e);
  }
}
