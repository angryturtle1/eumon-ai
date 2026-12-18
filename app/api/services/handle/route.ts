import { NextResponse } from 'next/server';
import type { HandleInput } from '@/lib/types';
import { handleService } from '@/lib/services';

export async function POST(req: Request) {
  let body: HandleInput;
  try {
    body = (await req.json()) as HandleInput;
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 });
  }
  if (!body?.serviceId) {
    return NextResponse.json({ error: 'serviceId is required' }, { status: 400 });
  }
  return NextResponse.json(await handleService(body));
}