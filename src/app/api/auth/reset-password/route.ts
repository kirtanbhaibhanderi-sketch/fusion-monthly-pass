import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import crypto from 'crypto';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('FATAL: JWT_SECRET is not configured in environment variables');
  return new TextEncoder().encode(secret);
};

function hashPassword(password: string) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function POST(req: Request) {
  try {
    const { email, otp, newPassword } = await req.json();

    if (!email || !otp || !newPassword) {
      return NextResponse.json({ error: 'Email, OTP, and new password are required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get('reset_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Reset session expired. Please request a new OTP.' }, { status: 400 });
    }

    try {
      const { payload } = await jwtVerify(token, getJwtSecret());
      
      if (payload.email !== email.trim().toLowerCase()) {
        return NextResponse.json({ error: 'Invalid email for this reset session' }, { status: 400 });
      }

      if (payload.otp !== otp.trim()) {
        return NextResponse.json({ error: 'Invalid OTP' }, { status: 400 });
      }
    } catch (jwtError) {
      return NextResponse.json({ error: 'Invalid or expired reset session' }, { status: 400 });
    }

    // OTP is valid! Update the password
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(newPassword) }
    });

    // Clear the reset cookie
    const cookieStoreDelete = await cookies();
    cookieStoreDelete.delete('reset_token');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error resetting password:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
