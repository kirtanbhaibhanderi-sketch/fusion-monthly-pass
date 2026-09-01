import { NextResponse } from 'next/server';

export async function GET() {
  return new NextResponse('loaderio-b0ff26b2f593be61e83200cc7ce03665', {
    status: 200,
    headers: { 'Content-Type': 'text/plain' }
  });
}
