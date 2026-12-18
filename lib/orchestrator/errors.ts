// 라우트가 HTTP 상태로 바꿔 보낼 수 있는 오류
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** 라우트 공통: 오류는 항상 { error } + 알맞은 상태 (docs/02 3절) */
export function toErrorResponse(e: unknown): Response {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: '서버에서 처리하지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await req.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
