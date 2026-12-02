import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE,
  createSessionToken,
  validateDemoLogin,
} from '@/lib/session';

export async function POST(request: Request) {
  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid JSON body', statusCode: 400 },
      { status: 400 },
    );
  }

  const username = body.username?.trim() ?? '';
  const password = body.password ?? '';

  if (!validateDemoLogin(username, password)) {
    return NextResponse.json(
      { success: false, message: 'Invalid username or password', statusCode: 401 },
      { status: 401 },
    );
  }

  const token = createSessionToken(username);
  const response = NextResponse.json({
    success: true,
    user: { username },
  });

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  });

  return response;
}