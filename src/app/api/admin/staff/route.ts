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
      where: isOwner ? { role: 'CASHIER', cinemaId: cinemaId } : {},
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

    const { username, password, email, cinemaId, role } = await req.json();

    if (!username || !password || !email) {
      return NextResponse.json({ error: 'Username, password, and email are required' }, { status: 400 });
    }

    // Owner restrictions
    if (isOwner && cinemaId !== ownerCinemaId) {
      return NextResponse.json({ error: 'You can only add staff to your own cinema' }, { status: 403 });
    }
    
    const assignedRole = isOwner ? 'CASHIER' : (role || 'CASHIER');
    if (isOwner && assignedRole !== 'CASHIER') {
      return NextResponse.json({ error: 'Owners can only create cashiers' }, { status: 403 });
    }

    // Check if user already exists by username or email
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: username.trim(), mode: 'insensitive' } },
          { email: { equals: email.trim(), mode: 'insensitive' } }
        ]
      }
    });

    if (existingUser) {
      // Update existing staff member's role, password, and cinema assignment seamlessly!
      const updatedUser = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          username: username.trim(),
          passwordHash: hashPassword(password),
          email: email.trim(),
          role: assignedRole,
          cinemaId: cinemaId || null
        }
      });
      return NextResponse.json({ success: true, user: updatedUser, message: 'Existing staff profile updated successfully!' });
    }

    const user = await prisma.user.create({
      data: {
        username: username.trim(),
        passwordHash: hashPassword(password),
        email: email.trim(),
        role: assignedRole,
        cinemaId: cinemaId || null
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error('Error creating/updating staff:', error);
    return NextResponse.json({ error: error?.message || 'Failed to process staff account' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await req.json();

    if (!id) {
      return NextResponse.json({ error: 'Staff ID is required' }, { status: 400 });
    }

    const staffMember = await prisma.user.findUnique({ where: { id } });
    
    if (!staffMember) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    // Owner restrictions: Owners can only delete staff from their own cinema
    if (session.role === 'OWNER') {
      if (staffMember.cinemaId !== session.cinemaId) {
        return NextResponse.json({ error: 'You can only delete staff from your own cinema' }, { status: 403 });
      }
      if (staffMember.role === 'OWNER' && staffMember.id !== session.userId) {
         // Owners might be able to delete other cashiers, but maybe they shouldn't delete other owners? Or maybe they can.
      }
    }

    // Prevent deleting oneself
    if (staffMember.id === session.userId) {
       return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 });
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting staff:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
