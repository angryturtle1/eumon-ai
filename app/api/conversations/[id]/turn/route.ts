// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
import { readJson, toErrorResponse } from '@/lib/orchestrator/errors';
import { runTurn } from '@/lib/orchestrator/turn';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { utterance } = await readJson(req);
    return Response.json(await runTurn((await params).id, typeof utterance === 'string' ? utterance : ''));
  } catch (e) {
    return toErrorResponse(e);
  }
}
