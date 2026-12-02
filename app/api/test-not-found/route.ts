import { NextResponse } from 'next/server';

/**
 * Isolated test endpoint — always returns HTTP 404 with JSON body.
 * Remove this route when the Axios verification exercise is complete.
 */
export async function GET() {
  return NextResponse.json(
    {
      success: false,
      message: 'Resource not found',
      statusCode: 404,
    },
    { status: 404 },
  );
}