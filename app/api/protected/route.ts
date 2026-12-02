import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';

/**
 * Demo protected API — requires session cookie set by POST /api/auth/login.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        message: 'Unauthorized',
        statusCode: 401,
      },
      { status: 401 },
    );
  }

  return NextResponse.json({
    success: true,
    message: 'Protected resource loaded',
    user,
  });
}