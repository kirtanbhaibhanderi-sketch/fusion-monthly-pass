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
      const formattedPhone = pass.phone ? `="` + pass.phone.trim() + `"` : '""';
      return [
        pass.id,
        `"${pass.name.replace(/"/g, '""')}"`, // Escape quotes
        formattedPhone,
        `"${pass.email}"`,
        `"${new Date(pass.dob).toLocaleDateString()}"`,
        `"${pass.cinema?.name || 'N/A'}"`,
        `"${pass.cashier?.username || 'Online Checkout'}"`,
        `"${new Date(pass.createdAt).toLocaleString()}"`,
        pass.expiresAt ? `"${new Date(pass.expiresAt).toLocaleDateString()}"` : '"N/A"',
        pass.totalLimit,
        pass.usesLeft,
        `"${pass.isPaid ? 'Yes' : 'No'}"`,
        pass.pricePaid,
        `"${pass.razorpayOrderId || 'N/A'}"`,
        `"${pass.razorpayPaymentId || 'N/A'}"`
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
