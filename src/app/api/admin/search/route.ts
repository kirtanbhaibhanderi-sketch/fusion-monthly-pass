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

    if (!query) {
      const recentPasses = await prisma.pass.findMany({
        where: session.role === 'OWNER' && session.cinemaId ? { cinemaId: session.cinemaId } : {},
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { cinema: { select: { name: true } } }
      });
      return NextResponse.json({ success: true, passes: recentPasses });
    }

    if (query.length < 3) {
      return NextResponse.json({ error: 'Search query must be at least 3 characters' }, { status: 400 });
    }

    const isOwner = session.role === 'OWNER';
    const cinemaId = session.cinemaId;

    // Validate UUID to prevent Prisma Postgres cast crashes when searching phone numbers
    const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query);

    // Smart phone number detection: extract the core 10 digits to bypass country code mismatches
    const cleanPhone = query.replace(/\D/g, '');
    const phoneQueries = [{ phone: { contains: query } }];
    if (cleanPhone.length >= 8) {
      phoneQueries.push({ phone: { contains: cleanPhone.slice(-10) } });
    }

    // Search by email, phone, or ID
    const passes = await prisma.pass.findMany({
      where: {
        ...(isOwner && cinemaId ? { cinemaId: cinemaId } : {}),
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          ...phoneQueries,
          ...(isValidUUID ? [{ id: { equals: query } }] : [])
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
