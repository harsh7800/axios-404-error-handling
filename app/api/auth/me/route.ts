import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        message: 'Not authenticated',
        statusCode: 401,
      },
      { status: 401 },
    );
  }

  return NextResponse.json({
    success: true,
    user,
  });
}