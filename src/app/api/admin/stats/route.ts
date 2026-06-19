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

    // Calculate Trailing 7-Day Revenue Trend
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0]; // YYYY-MM-DD
      
      const dayPasses = recentPasses.filter(p => p.createdAt.toISOString().split('T')[0] === dateStr);
      const dayRevenue = dayPasses.reduce((sum, p) => sum + p.pricePaid, 0);
      
      // Format as "Mon", "Tue" etc for the chart x-axis
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      
      chartData.push({
        date: dayName,
        fullDate: dateStr,
        revenue: dayRevenue,
        passes: dayPasses.length
      });
    }

    return NextResponse.json({
      success: true,
      stats: {
        totalCards,
        totalRevenue,
        totalUses,
      },
      chartData,
      recentPasses,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
