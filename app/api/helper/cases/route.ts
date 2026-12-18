// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
// 기본은 waiting_match 건. 도움자가 맡은 건을 다시 보려면 ?status=matched
import { connection } from 'next/server';
import { db } from '@/lib/db';
import { parseCaseStatus } from '@/lib/orchestrator/cases';
import { toErrorResponse } from '@/lib/orchestrator/errors';

export async function GET(req: Request) {
  await connection();   // 요청마다 실행 (빌드 때 미리 만들지 않음). try 밖에 둬야 함
  try {
    const status = parseCaseStatus(new URL(req.url).searchParams.get('status'));
    return Response.json(await db().listCases(status));
  } catch (e) {
    return toErrorResponse(e);
  }
}
