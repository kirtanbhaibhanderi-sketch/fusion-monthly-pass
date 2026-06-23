import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import crypto from 'crypto';

function hashPassword(password: string) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    }

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    const user = await prisma.user.findUnique({
      where: { username: cleanUsername }
    });

    if (!user || user.passwordHash !== hashPassword(cleanPassword)) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // Create secure session
    await createSession({
      userId: user.id,
      username: user.username,
      role: user.role,
      cinemaId: user.cinemaId
    });

    return NextResponse.json({ success: true, role: user.role });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
