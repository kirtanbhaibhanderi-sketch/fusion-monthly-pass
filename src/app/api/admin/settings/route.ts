import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await prisma.systemSettings.findUnique({
      where: { id: 'global' },
    });
    const defaultCinema = await prisma.cinema.findFirst();

    // Public fields only – safe to expose to checkout page & anonymous visitors
    const publicData = {
      price: defaultCinema?.price ?? settings?.price ?? 449,
      currency: defaultCinema?.currency ?? settings?.currency ?? 'INR',
      upiId: defaultCinema?.upiId ?? settings?.upiId ?? '',
      whatsappNumber: defaultCinema?.whatsappNumber ?? '',
      cinemaName: defaultCinema?.name ?? 'Fusion Cinemas',
      address: defaultCinema?.address ?? '',
      googleMapsUrl: defaultCinema?.googleMapsUrl ?? '',
      defaultCinemaId: defaultCinema?.id ?? null,
      passValidityDays: settings?.passValidityDays ?? 30,
    };

    // Admin/Owner-only extended fields – never expose to anonymous callers
    const session = await getSession();
    const isPrivileged = session && (session.role === 'ADMIN' || session.role === 'OWNER');

    if (isPrivileged) {
      return NextResponse.json({
        ...publicData,
        supportEmail: defaultCinema?.supportEmail ?? settings?.supportEmail ?? '',
        supportEmail2: defaultCinema?.supportEmail2 ?? settings?.supportEmail2 ?? '',
        supportMessage: settings?.supportMessage ?? '',
        supportPhone: settings?.supportPhone ?? '',
        supportPhone2: defaultCinema?.supportPhone2 ?? settings?.supportPhone2 ?? '',
        supportAddress: settings?.supportAddress ?? '',
      });
    }

    return NextResponse.json(publicData);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { newPrice, newCurrency, newUpiId, whatsappNumber, cinemaName, address, supportEmail, supportEmail2, googleMapsUrl, passValidityDays, supportMessage, supportPhone, supportPhone2, supportAddress } = body;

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
        passValidityDays: passValidityDays !== undefined ? Number(passValidityDays) : settings!.passValidityDays,
        supportMessage: supportMessage !== undefined ? supportMessage : settings!.supportMessage,
        supportEmail: supportEmail !== undefined ? supportEmail : settings!.supportEmail,
        supportEmail2: supportEmail2 !== undefined ? supportEmail2 : settings!.supportEmail2,
        supportPhone: supportPhone !== undefined ? supportPhone : settings!.supportPhone,
        supportPhone2: supportPhone2 !== undefined ? supportPhone2 : settings!.supportPhone2,
        supportAddress: supportAddress !== undefined ? supportAddress : settings!.supportAddress,
      },
    });

    // Also update default cinema if it exists
    const defaultCinema = await prisma.cinema.findFirst();
    if (defaultCinema) {
      await prisma.cinema.update({
        where: { id: defaultCinema.id },
        data: {
          whatsappNumber: whatsappNumber !== undefined ? whatsappNumber : defaultCinema.whatsappNumber,
          name: cinemaName || defaultCinema.name,
          address: address !== undefined ? address : defaultCinema.address,
          supportEmail: supportEmail !== undefined ? supportEmail : defaultCinema.supportEmail,
          supportEmail2: supportEmail2 !== undefined ? supportEmail2 : defaultCinema.supportEmail2,
          supportPhone2: supportPhone2 !== undefined ? supportPhone2 : defaultCinema.supportPhone2,
          googleMapsUrl: googleMapsUrl !== undefined ? googleMapsUrl : defaultCinema.googleMapsUrl,
          price: newPrice !== undefined ? Number(newPrice) : defaultCinema.price,
          currency: newCurrency || defaultCinema.currency,
          upiId: newUpiId || defaultCinema.upiId
        }
      });
    }

    return NextResponse.json({ success: true, settings: updatedSettings });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
