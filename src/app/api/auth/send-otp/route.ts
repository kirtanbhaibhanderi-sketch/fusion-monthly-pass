import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOtpEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const { email, identifier, cinemaName, checkExisting, phone } = await req.json();

    const targetIdentifier = identifier || email;

    if (!targetIdentifier) {
      return NextResponse.json({ error: 'Email or phone number is required' }, { status: 400 });
    }

    // If this request is for CREATING a new pass (e.g. from the Cashier), block if the customer already exists
    if (checkExisting) {
      const duplicatePass = await prisma.pass.findFirst({
        where: {
          OR: [
            ...(email ? [{ email: email }] : []),
            ...(phone ? [{ phone: phone }] : [])
          ]
        }
      });

      if (duplicatePass) {
        return NextResponse.json({ error: 'An active pass already exists for this email or phone number in the database.' }, { status: 400 });
      }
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

    // Generate a 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Expire in 10 minutes
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);

    // Upsert the OTP in the database (replace existing one if they click resend)
    await prisma.otpVerification.upsert({
      where: { email: targetEmail },
      update: { otp, expiresAt },
      create: { email: targetEmail, otp, expiresAt }
    });

    // Send the email
    const emailResult = await sendOtpEmail(targetEmail, otp, cinemaName || 'Fusion Cinemas');

    if (!emailResult.success) {
      return NextResponse.json({ error: emailResult.error || 'Failed to send OTP email' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'OTP sent successfully' });
  } catch (error: any) {
    console.error('Error in send-otp:', error);
    return NextResponse.json({ error: `Server Error: ${error?.message || 'Unknown'}` }, { status: 500 });
  }
}
