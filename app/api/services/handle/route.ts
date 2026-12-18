import { NextResponse } from 'next/server';
import type { HandleInput } from '@/lib/types';
import { handleService } from '@/lib/services';

export async function POST(req: Request) {
  const body = (await req.json()) as HandleInput;
  if (!body?.serviceId) {
    return NextResponse.json({ error: 'serviceId is required' }, { status: 400 });
  }
  return NextResponse.json(await handleService(body));
}