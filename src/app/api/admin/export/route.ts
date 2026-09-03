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

    // Fetch all passes with their relations
    const passes = await prisma.pass.findMany({
      where: session.role === 'OWNER' && session.cinemaId ? { cinemaId: session.cinemaId } : {},
      orderBy: { createdAt: 'desc' },
      include: {
        cashier: { select: { username: true } },
        cinema: { select: { name: true } }
      }
    });

    // Define CSV Headers
    const headers = [
      'Pass ID',
      'Customer Name',
      'Phone',
      'Email',
      'Date of Birth',
      'Location',
      'Cashier',
      'Created At',
      'Valid Thru',
      'Total Limit',
      'Uses Left',
      'Revenue Collected (Paid)',
      'Price Paid',
      'Razorpay Order ID',
      'Razorpay Payment ID'
    ];

    // Create CSV rows
    const rows = passes.map(pass => {
      const formattedPhone = pass.phone ? pass.phone.trim() : '';
      
      const dobDate = pass.dob ? new Date(pass.dob) : null;
      const dobStr = dobDate && !isNaN(dobDate.getTime()) 
        ? `${String(dobDate.getDate()).padStart(2, '0')}/${String(dobDate.getMonth() + 1).padStart(2, '0')}/${dobDate.getFullYear()}`
        : 'N/A';

      const createdDate = pass.createdAt ? new Date(pass.createdAt) : null;
      const createdStr = createdDate && !isNaN(createdDate.getTime()) 
        ? `${String(createdDate.getDate()).padStart(2, '0')}/${String(createdDate.getMonth() + 1).padStart(2, '0')}/${createdDate.getFullYear()}`
        : 'N/A';

      const expiresDate = pass.expiresAt ? new Date(pass.expiresAt) : null;
      const expiresStr = expiresDate && !isNaN(expiresDate.getTime()) 
        ? `${String(expiresDate.getDate()).padStart(2, '0')}/${String(expiresDate.getMonth() + 1).padStart(2, '0')}/${expiresDate.getFullYear()}`
        : 'N/A';

      const escapeCsv = (str: any) => {
        if (str === null || str === undefined) return '';
        const s = String(str).trim();
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
          return `"${s.replace(/"/g, '""')}"`;
        }
        return s;
      };

      return [
        escapeCsv(pass.id),
        escapeCsv(pass.name),
        escapeCsv(formattedPhone),
        escapeCsv(pass.email),
        escapeCsv(dobStr),
        escapeCsv(pass.cinema?.name || 'N/A'),
        escapeCsv(pass.cashier?.username || 'Online Checkout'),
        escapeCsv(createdStr),
        escapeCsv(expiresStr),
        pass.totalLimit,
        pass.usesLeft,
        escapeCsv(pass.isPaid ? 'Yes' : 'No'),
        pass.pricePaid,
        escapeCsv(pass.razorpayOrderId || 'N/A'),
        escapeCsv(pass.razorpayPaymentId || 'N/A')
      ].join(',');
    });

    // Combine headers and rows
    const csvContent = [headers.join(','), ...rows].join('\n');

    // Return as a downloadable file
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="fusion_passes_export.csv"'
      }
    });

  } catch (error) {
    console.error('Error exporting CSV:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
