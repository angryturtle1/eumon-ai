// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
import { readJson, toErrorResponse } from '@/lib/orchestrator/errors';
import { redeem } from '@/lib/orchestrator/start';

export async function POST(req: Request) {
  try {
    const { code } = await readJson(req);
    return Response.json(await redeem(code));
  } catch (e) {
    return toErrorResponse(e);
  }
}
