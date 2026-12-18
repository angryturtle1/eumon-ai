// 얇은 껍데기 (D). 본체는 lib/orchestrator. 계약은 docs/02-contract.md 3절.
import { ALERT_ACTIONS, resolveAlert, type AlertAction } from '@/lib/orchestrator/alerts';
import { HttpError, readJson, toErrorResponse } from '@/lib/orchestrator/errors';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { action } = await readJson(req);
    if (typeof action !== 'string' || !(ALERT_ACTIONS as string[]).includes(action)) {
      throw new HttpError(400, `action은 ${ALERT_ACTIONS.join(', ')} 중 하나예요.`);
    }
    return Response.json(await resolveAlert((await params).id, action as AlertAction));
  } catch (e) {
    return toErrorResponse(e);
  }
}
