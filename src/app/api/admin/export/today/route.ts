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

    // 1. Fetch Today's Scans (Admissions)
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
      'Customer Name',
      'Phone',
      'Location',
      'Movie Scanned',
      'Tickets Left'
    ];

    // Map Scans to CSV rows
    const scanRows = scans.map(scan => {
      return [
        new Date(scan.usedAt).toLocaleString(),
        `"${scan.pass?.name?.replace(/"/g, '""') || 'Unknown'}"`,
        `"${scan.pass?.phone || 'N/A'}"`,
        `"${scan.pass?.cinema?.name || 'Online / Global'}"`,
        `"${scan.movieName?.replace(/"/g, '""') || 'Movie Entry'}"`,
        scan.pass?.usesLeft || 0
      ].join(',');
    });

    // Combine headers and rows
    const csvContent = [
      headers.join(','), 
      ...scanRows
    ].join('\n');

    const dateStr = startOfDay.toISOString().split('T')[0];

    // Return as a downloadable file
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="fusion_daily_scans_${dateStr}.csv"`
      }
    });

  } catch (error) {
    console.error('Error exporting daily CSV:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
