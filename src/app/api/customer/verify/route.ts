import { NextResponse } from 'next/server';
import { verifyMagicLinkToken, createCustomerSession } from '@/lib/customerAuth';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('token');

    if (!token) {
      return NextResponse.redirect(new URL('/my-pass?error=Missing token', req.url));
    }

    const payload = await verifyMagicLinkToken(token);

    if (!payload || !payload.email) {
      return NextResponse.redirect(new URL('/my-pass?error=Invalid or expired link', req.url));
    }

    // Create session cookie
    await createCustomerSession(payload.email);

    // Redirect to dashboard
    return NextResponse.redirect(new URL('/my-pass/dashboard', req.url));
  } catch (error) {
    console.error('Error verifying magic link:', error);
    return NextResponse.redirect(new URL('/my-pass?error=Verification failed', req.url));
  }
}
