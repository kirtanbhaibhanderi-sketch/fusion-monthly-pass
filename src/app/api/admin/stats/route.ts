import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Aggregate statistics
    const totalCards = await prisma.pass.count();
    
    // Sum revenue
    const passes = await prisma.pass.findMany({ select: { pricePaid: true } });
    const totalRevenue = passes.reduce((sum, pass) => sum + pass.pricePaid, 0);

    // Total Uses
    const totalUses = await prisma.usageLog.count();

    // Fetch a full ledger of passes (up to 500 for performance)
    const recentPasses = await prisma.pass.findMany({
      take: 500,
      orderBy: { createdAt: 'desc' },
      include: {
        cashier: { select: { username: true } },
        cinema: { select: { name: true } }
      }
    });

    return NextResponse.json({
      success: true,
      stats: {
        totalCards,
        totalRevenue,
        totalUses,
      },
      recentPasses,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
