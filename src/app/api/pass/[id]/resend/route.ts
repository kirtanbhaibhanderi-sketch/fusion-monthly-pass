import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendDigitalPassEmail } from '@/lib/email';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const pass = await prisma.pass.findUnique({
      where: { id },
      include: {
        cinema: true
      }
    });

    if (!pass) {
      return NextResponse.json({ error: 'Pass not found' }, { status: 404 });
    }

    if (!pass.email) {
      return NextResponse.json({ error: 'No email associated with this pass' }, { status: 400 });
    }

    // Determine the base URL dynamically based on the request headers or fallback to localhost
    const host = request.headers.get('host') || 'localhost:3000';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const baseUrl = `${protocol}://${host}`;
    const publicUrl = `${baseUrl}/p/${pass.id}`;

    // Re-send the email
    const emailResult = await sendDigitalPassEmail(
      pass.email,
      pass.name,
      publicUrl,
      pass.qrCodeUrl || publicUrl,
      pass.expiresAt || new Date(),
      pass.cinema?.name || 'Fusion Cinemas'
    );

    if (!emailResult.success) {
      return NextResponse.json({ error: 'Failed to send email. Please try again later.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Digital pass sent to your email successfully.' });
  } catch (error) {
    console.error('Error resending email:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
