import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const cinema = await prisma.cinema.findUnique({
      where: { id: resolvedParams.id }
    });
    if (!cinema) return NextResponse.json({ error: 'Cinema not found' }, { status: 404 });
    return NextResponse.json({ success: true, cinema });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // If they are an OWNER, ensure they only edit their own cinema
    if (session.role === 'OWNER' && session.cinemaId !== resolvedParams.id) {
      return NextResponse.json({ error: 'Forbidden. You can only edit your own cinema.' }, { status: 403 });
    }

    const { name, price, currency, whatsappNumber, upiId, address, googleMapsUrl, supportEmail, supportEmail2, supportPhone2, customBannerUrl, customLogoUrl } = await req.json();

    const dataToUpdate: any = {
      price: price !== undefined && price !== null ? parseFloat(price) : null,
      currency: currency || null,
      whatsappNumber: whatsappNumber || null,
      upiId: upiId || null,
      address: address || null,
      googleMapsUrl: googleMapsUrl || null,
      supportEmail: supportEmail || null,
      supportEmail2: supportEmail2 || null,
      supportPhone2: supportPhone2 || null,
      customBannerUrl: customBannerUrl || null,
      customLogoUrl: customLogoUrl || null,
    };

    if (name && name.trim()) {
      dataToUpdate.name = name.trim();
    }

    const updatedCinema = await prisma.cinema.update({
      where: { id: resolvedParams.id },
      data: dataToUpdate
    });

    return NextResponse.json({ success: true, cinema: updatedCinema });
  } catch (error) {
    console.error('Error updating cinema settings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
