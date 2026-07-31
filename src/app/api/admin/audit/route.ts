import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER' && session.role !== 'CASHIER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isOwner = session.role === 'OWNER';
    const isCashier = session.role === 'CASHIER';
    const cinemaId = session.cinemaId;

    // Calculate today's date range in IST (Asia/Kolkata)
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    // Fetch transactions created today
    const whereCondition: any = {
      createdAt: { gte: startOfDay },
      ...(isOwner && cinemaId ? { pass: { cinemaId } } : {}),
      ...(isCashier && session.userId ? { pass: { cashierId: session.userId } } : {})
    };

    const todayTransactions = await prisma.transactionHistory.findMany({
      where: whereCondition,
      include: {
        pass: {
          select: {
            name: true,
            phone: true,
            email: true,
            paymentMethod: true,
            cashier: { select: { username: true } },
            cinema: { select: { name: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Also fetch passes created today (in case any pass wasn't logged in transactionHistory yet)
    const todayPasses = await prisma.pass.findMany({
      where: {
        createdAt: { gte: startOfDay },
        isPaid: true,
        ...(isOwner && cinemaId ? { cinemaId } : {}),
        ...(isCashier && session.userId ? { cashierId: session.userId } : {})
      },
      include: {
        cashier: { select: { username: true } },
        cinema: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    let upiTotal = 0;
    let upiCount = 0;
    let cashTotal = 0;
    let cashCount = 0;
    let compCount = 0;
    let onlineTotal = 0;
    let onlineCount = 0;

    // Aggregate statistics from today's passes
    todayPasses.forEach(pass => {
      const method = (pass.paymentMethod || '').toUpperCase();
      const amount = pass.pricePaid || 0;

      if (method === 'CASH') {
        cashTotal += amount;
        cashCount++;
      } else if (method === 'COMPLIMENTARY' || amount === 0) {
        compCount++;
      } else if (method === 'RAZORPAY' || method === 'RAZORPAY_ONLINE' || method === 'ONLINE' || pass.razorpayOrderId) {
        onlineTotal += amount;
        onlineCount++;
      } else {
        // Cashier Desk UPI / Soundbox
        upiTotal += amount;
        upiCount++;
      }
    });

    const grandTotal = upiTotal + cashTotal + onlineTotal;
    const grandCount = upiCount + cashCount + compCount + onlineCount;

    return NextResponse.json({
      success: true,
      audit: {
        date: startOfDay.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }),
        upiTotal,
        upiCount,
        cashTotal,
        cashCount,
        compCount,
        onlineTotal,
        onlineCount,
        grandTotal,
        grandCount
      },
      passes: todayPasses,
      transactions: todayTransactions
    });
  } catch (error: any) {
    console.error('Error fetching daily audit:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
