import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query || query.length < 3) {
      return NextResponse.json({ error: 'Search query must be at least 3 characters' }, { status: 400 });
    }

    const isOwner = session.role === 'OWNER';
    const cinemaId = session.cinemaId;

    // Search by name, email, or phone
    const passes = await prisma.pass.findMany({
      where: {
        ...(isOwner && cinemaId ? { cinemaId: cinemaId } : {}),
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
          { id: { equals: query } }
        ]
      },
      take: 20, // Limit results to prevent massive payloads
      orderBy: { createdAt: 'desc' },
      include: {
        cinema: { select: { name: true } }
      }
    });

    return NextResponse.json({ success: true, passes });
  } catch (error) {
    console.error('Error searching passes:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
