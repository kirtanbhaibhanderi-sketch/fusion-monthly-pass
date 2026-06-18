import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await prisma.systemSettings.findUnique({
      where: { id: 'global' },
    });
    
    // We omit adminPin for the public GET route since the checkout page needs price/currency/upiId
    return NextResponse.json({
      price: settings?.price || 449,
      currency: settings?.currency || 'INR',
      upiId: settings?.upiId || 'samparkpandya@okaxis',
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

import { getSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { newPrice, newCurrency, newUpiId } = body;

    const settings = await prisma.systemSettings.findUnique({
      where: { id: 'global' },
    });

    // Update settings
    const updatedSettings = await prisma.systemSettings.update({
      where: { id: 'global' },
      data: {
        price: newPrice !== undefined ? Number(newPrice) : settings!.price,
        currency: newCurrency || settings!.currency,
        upiId: newUpiId || settings!.upiId,
      },
    });

    return NextResponse.json({ success: true, settings: updatedSettings });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
