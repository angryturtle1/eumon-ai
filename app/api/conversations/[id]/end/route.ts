// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
import { endConversation } from '@/lib/orchestrator/end';
import { toErrorResponse } from '@/lib/orchestrator/errors';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    return Response.json(await endConversation((await params).id));
  } catch (e) {
    return toErrorResponse(e);
  }
}
