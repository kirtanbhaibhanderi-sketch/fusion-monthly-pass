import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { sendDigitalPassEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OWNER' || !session.cinemaId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { passId } = await req.json();

    if (!passId) {
      return NextResponse.json({ error: 'Missing passId' }, { status: 400 });
    }

    // Verify the pass belongs to this cinema
    const pass = await prisma.pass.findUnique({
      where: { id: passId },
      include: { cinema: true }
    });

    if (!pass || pass.cinemaId !== session.cinemaId) {
      return NextResponse.json({ error: 'Pass not found' }, { status: 404 });
    }

    // Update pass to paid
    const updatedPass = await prisma.pass.update({
      where: { id: passId },
      data: { isPaid: true }
    });

    // Send email
    const host = req.headers.get('host') || 'fusion-monthly-pass.vercel.app';
    const protocol = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = process.env.BASE_URL || `${protocol}://${host}`;
    
    const publicUrl = `${baseUrl}/p/${updatedPass.id}`;
    
    if (updatedPass.qrCodeUrl && updatedPass.expiresAt) {
      console.log(`[APPROVE] Sending email to ${updatedPass.email}`);
      await sendDigitalPassEmail(
        updatedPass.email, 
        updatedPass.name, 
        publicUrl, 
        updatedPass.qrCodeUrl, 
        updatedPass.expiresAt,
        pass.cinema?.name || 'Fusion Cinemas'
      );
    }

    return NextResponse.json({ success: true, pass: updatedPass });
  } catch (error: any) {
    console.error('Error approving pass:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
