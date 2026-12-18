// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
import { connection } from 'next/server';
import { db } from '@/lib/db';
import { HttpError, readJson, toErrorResponse } from '@/lib/orchestrator/errors';
import { startConversation } from '@/lib/orchestrator/start';

export async function GET(req: Request) {
  await connection();   // 요청마다 실행 (빌드 때 미리 만들지 않음). try 밖에 둬야 함
  try {
    const elderId = new URL(req.url).searchParams.get('elderId');
    if (!elderId) throw new HttpError(400, 'elderId가 필요해요.');
    return Response.json(await db().listConversations(elderId));
  } catch (e) {
    return toErrorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const { elderId, consents } = await readJson(req);
    return Response.json(await startConversation(elderId, consents), { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}
