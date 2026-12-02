import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/session';

/**
 * Demo-only: invalidates the session cookie and returns HTTP 401
 * with a "Session has expired" payload (typical expired-token API response).
 */
export async function POST() {
  const response = NextResponse.json(
    {
      success: false,
      message: 'Session has expired',
      code: 'SESSION_EXPIRED',
      statusCode: 401,
    },
    { status: 401 },
  );

  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });

  return response;
}