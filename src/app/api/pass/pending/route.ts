import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OWNER' || !session.cinemaId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const passes = await prisma.pass.findMany({
      where: {
        cinemaId: session.cinemaId,
        isPaid: false
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ success: true, passes });
  } catch (error) {
    console.error('Error fetching pending passes:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
