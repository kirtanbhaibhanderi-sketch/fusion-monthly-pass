import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const isOwner = session.role === 'OWNER';
    const cinemaId = session.cinemaId;

    // Determine 'today' boundaries in local time (or server time)
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // 1. Fetch Today's Transactions (Revenue / Sales)
    const transactions = await prisma.transactionHistory.findMany({
      where: {
        createdAt: { gte: startOfDay, lte: endOfDay },
        ...(isOwner && cinemaId ? { pass: { cinemaId: cinemaId } } : {})
      },
      orderBy: { createdAt: 'desc' },
      include: {
        pass: {
          select: { name: true, phone: true, usesLeft: true, cinema: { select: { name: true } } }
        }
      }
    });

    // 2. Fetch Today's Scans (Admissions)
    const scans = await prisma.usageLog.findMany({
      where: {
        usedAt: { gte: startOfDay, lte: endOfDay },
        ...(isOwner && cinemaId ? { pass: { cinemaId: cinemaId } } : {})
      },
      orderBy: { usedAt: 'desc' },
      include: {
        pass: {
          select: { name: true, phone: true, usesLeft: true, cinema: { select: { name: true } } }
        }
      }
    });

    // Define CSV Headers
    const headers = [
      'Date & Time',
      'Record Type',
      'Customer Name',
      'Phone',
      'Location',
      'Amount Collected',
      'Movie Scanned',
      'Tickets Left'
    ];

    // Map Transactions to CSV rows
    const txRows = transactions.map(tx => {
      return [
        new Date(tx.createdAt).toLocaleString(),
        `"${tx.type}"`,
        `"${tx.pass?.name?.replace(/"/g, '""') || 'Unknown'}"`,
        `"${tx.pass?.phone || 'N/A'}"`,
        `"${tx.pass?.cinema?.name || 'Online / Global'}"`,
        tx.amount,
        `"N/A"`, // Movie scanned
        tx.pass?.usesLeft || 0
      ].join(',');
    });

    // Map Scans to CSV rows
    const scanRows = scans.map(scan => {
      return [
        new Date(scan.usedAt).toLocaleString(),
        `"CARD_SCAN"`,
        `"${scan.pass?.name?.replace(/"/g, '""') || 'Unknown'}"`,
        `"${scan.pass?.phone || 'N/A'}"`,
        `"${scan.pass?.cinema?.name || 'Online / Global'}"`,
        0, // Amount collected
        `"${scan.movieName?.replace(/"/g, '""') || 'Movie Entry'}"`,
        scan.pass?.usesLeft || 0
      ].join(',');
    });

    // Combine them (Transactions first, then Scans)
    const csvContent = [
      headers.join(','), 
      ...txRows, 
      ...scanRows
    ].join('\n');

    const dateStr = startOfDay.toISOString().split('T')[0];

    // Return as a downloadable file
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="fusion_daily_report_${dateStr}.csv"`
      }
    });

  } catch (error) {
    console.error('Error exporting daily CSV:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
