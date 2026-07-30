import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isOwner = session.role === 'OWNER';
    const cinemaId = session.cinemaId;

    if (isOwner && !cinemaId) {
      return NextResponse.json({ error: 'Owner not assigned to a cinema' }, { status: 403 });
    }

    // Fetch transactions
    // Owners only see transactions for passes linked to their cinema
    const transactions = await prisma.transactionHistory.findMany({
      where: isOwner ? {
        pass: {
          cinemaId: cinemaId
        }
      } : {},
      include: {
        cashier: {
          select: {
            username: true
          }
        },
        pass: {
          select: {
            name: true,
            email: true,
            phone: true,
            usesLeft: true,
            paymentMethod: true,
            cashier: {
              select: {
                username: true
              }
            },
            cinema: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 1000 // Limit to 1000 most recent for performance in this initial version
    });

    return NextResponse.json({ success: true, transactions });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
