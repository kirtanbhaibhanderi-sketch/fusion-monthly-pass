import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

function hashPassword(password: string) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const staff = await prisma.user.findMany({
      where: { role: 'CASHIER' },
      include: { cinema: true },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json({ success: true, staff });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { username, password, cinemaId } = await req.json();

    if (!username || !password || !cinemaId) {
      return NextResponse.json({ error: 'Username, password, and cinema assignment are required' }, { status: 400 });
    }

    const user = await prisma.user.create({
      data: {
        username,
        passwordHash: hashPassword(password),
        role: 'CASHIER',
        cinemaId
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error('Error creating staff:', error);
    return NextResponse.json({ error: 'Username might already exist' }, { status: 400 });
  }
}
