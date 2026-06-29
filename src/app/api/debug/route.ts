import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    dbExists: !!process.env.DATABASE_URL,
    directExists: !!process.env.DIRECT_URL,
    jwtExists: !!process.env.JWT_SECRET,
    rzpKeyExists: !!process.env.RAZORPAY_KEY_ID,
    rzpSecretExists: !!process.env.RAZORPAY_KEY_SECRET,
    nextRzpExists: !!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  });
}
