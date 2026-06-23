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
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isOwner = session.role === 'OWNER';
    const cinemaId = session.cinemaId;

    if (isOwner && !cinemaId) {
      return NextResponse.json({ error: 'Owner not assigned to a cinema' }, { status: 403 });
    }

    const staff = await prisma.user.findMany({
      where: isOwner ? { role: 'CASHIER', cinemaId: cinemaId } : { role: { in: ['CASHIER', 'OWNER'] } },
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
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isOwner = session.role === 'OWNER';
    const ownerCinemaId = session.cinemaId;

    if (isOwner && !ownerCinemaId) {
      return NextResponse.json({ error: 'Owner not assigned to a cinema' }, { status: 403 });
    }

    const { username, password, cinemaId, role } = await req.json();

    if (!username || !password || !cinemaId) {
      return NextResponse.json({ error: 'Username, password, and cinema assignment are required' }, { status: 400 });
    }

    // Owner restrictions
    if (isOwner && cinemaId !== ownerCinemaId) {
      return NextResponse.json({ error: 'You can only add staff to your own cinema' }, { status: 403 });
    }
    
    const assignedRole = (isOwner || !role) ? 'CASHIER' : role;
    if (isOwner && assignedRole !== 'CASHIER') {
      return NextResponse.json({ error: 'Owners can only create cashiers' }, { status: 403 });
    }

    const user = await prisma.user.create({
      data: {
        username,
        passwordHash: hashPassword(password),
        role: assignedRole,
        cinemaId
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error('Error creating staff:', error);
    return NextResponse.json({ error: 'Username might already exist' }, { status: 400 });
  }
}
