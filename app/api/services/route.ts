import { NextResponse } from 'next/server';
import { listServices } from '@/lib/services';

export async function GET() {
  return NextResponse.json(listServices());
}