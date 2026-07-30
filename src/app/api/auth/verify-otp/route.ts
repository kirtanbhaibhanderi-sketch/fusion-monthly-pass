import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { email, identifier, otp } = await req.json();

    const targetIdentifier = identifier || email;

    if (!targetIdentifier || !otp) {
      return NextResponse.json({ error: 'Email/Phone and OTP are required' }, { status: 400 });
    }

    let targetEmail = targetIdentifier;

    // If it doesn't look like an email, assume it's a phone number and look it up
    if (!targetIdentifier.includes('@')) {
      const existingPass = await prisma.pass.findFirst({
        where: { phone: targetIdentifier },
        select: { email: true }
      });

      if (!existingPass) {
        return NextResponse.json({ error: 'No pass found with this phone number.' }, { status: 404 });
      }
      targetEmail = existingPass.email;
    }

    const verification = await prisma.otpVerification.findUnique({
      where: { email: targetEmail }
    });

    if (!verification) {
      return NextResponse.json({ error: 'No OTP found for this email/phone. Please request a new one.' }, { status: 400 });
    }

    if (verification.otp !== otp) {
      return NextResponse.json({ error: 'Invalid OTP' }, { status: 400 });
    }

    if (new Date() > verification.expiresAt) {
      return NextResponse.json({ error: 'OTP has expired' }, { status: 400 });
    }

    // Success! Delete the OTP record so it can't be reused
    await prisma.otpVerification.delete({
      where: { email: targetEmail }
    });

    // Optionally fetch the most recent pass if requested by the frontend (for renewal routing)
    const mostRecentPass = await prisma.pass.findFirst({
      where: { email: targetEmail },
      orderBy: { createdAt: 'desc' }
    });

    let passStatus = null;
    if (mostRecentPass) {
      const isExpired = mostRecentPass.expiresAt && new Date(mostRecentPass.expiresAt) < new Date();
      const isExhausted = mostRecentPass.usesLeft <= 0;
      passStatus = {
        id: mostRecentPass.id,
        needsRenewal: isExpired || isExhausted
      };
    }

    return NextResponse.json({ 
      success: true, 
      message: 'OTP verified successfully',
      pass: passStatus
    });
  } catch (error: any) {
    console.error('Error in verify-otp:', error);
    return NextResponse.json({ error: `Server Error: ${error?.message || 'Unknown'}` }, { status: 500 });
  }
}
