import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import nodemailer from 'nodemailer';
import { SignJWT } from 'jose';
import { cookies } from 'next/headers';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('FATAL: JWT_SECRET is not configured in environment variables');
  return new TextEncoder().encode(secret);
};

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      // Return success even if user not found to prevent email enumeration
      return NextResponse.json({ success: true });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Send email via SMTP
    if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_EMAIL,
          pass: process.env.SMTP_PASSWORD
        }
      });

      const mailOptions = {
        from: `"Fusion Monthly Pass" <${process.env.SMTP_EMAIL}>`,
        to: email,
        subject: 'Your Password Reset Code',
        html: `
          <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; text-align: center;">
            <h2 style="color: #0f172a;">Password Reset Request</h2>
            <p style="color: #475569; font-size: 16px;">You requested a password reset for your account. Please use the following 6-digit code to reset your password:</p>
            <div style="font-size: 32px; font-weight: bold; color: #fbbf24; margin: 20px 0; letter-spacing: 4px;">${otp}</div>
            <p style="color: #94a3b8; font-size: 14px;">If you did not request this, please ignore this email.</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
    } else {
      // Fallback for local testing if SMTP not configured
      console.log(`[MOCK EMAIL] Password Reset OTP for ${email}: ${otp}`);
    }

    // Create a stateless reset token valid for 15 minutes
    const token = await new SignJWT({ email, otp })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(getJwtSecret());

    // Set cookie
    (await cookies()).set('reset_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60,
      path: '/'
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error generating reset OTP:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
