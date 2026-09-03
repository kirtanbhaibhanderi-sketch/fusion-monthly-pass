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

    // Calculate 'today' boundaries in IST (India Standard Time) since Vercel servers run in UTC
    const now = new Date();
    const istString = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
    const istDate = new Date(istString);
    
    // Construct local IST boundaries, assuming the server is running in UTC
    const startOfDayIST = new Date(istDate.getFullYear(), istDate.getMonth(), istDate.getDate(), 0, 0, 0, 0);
    const endOfDayIST = new Date(istDate.getFullYear(), istDate.getMonth(), istDate.getDate(), 23, 59, 59, 999);
    
    // Shift back by 5.5 hours to get the absolute UTC timestamps for IST midnight
    const startOfDay = new Date(startOfDayIST.getTime() - (5.5 * 60 * 60 * 1000));
    const endOfDay = new Date(endOfDayIST.getTime() - (5.5 * 60 * 60 * 1000));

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
      const istTime = new Date(scan.usedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });
      const formattedPhone = scan.pass?.phone ? scan.pass.phone.trim() : '';

      const escapeCsv = (str: any) => {
        if (str === null || str === undefined) return '';
        const s = String(str).trim();
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
          return `"${s.replace(/"/g, '""')}"`;
        }
        return s;
      };

      return [
        escapeCsv(istTime),
        escapeCsv(scan.pass?.name || 'Unknown'),
        escapeCsv(formattedPhone),
        escapeCsv(scan.pass?.cinema?.name || 'Online / Global'),
        escapeCsv(scan.movieName || 'Movie Entry'),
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
