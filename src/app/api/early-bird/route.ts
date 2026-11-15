import { NextResponse } from 'next/server';
import { getEarlyBirdStatus } from '@/lib/earlyBird';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const status = await getEarlyBirdStatus();
    return NextResponse.json(status);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch early bird status' },
      { status: 500 }
    );
  }
}
