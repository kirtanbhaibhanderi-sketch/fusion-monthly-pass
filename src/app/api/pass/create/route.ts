import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { sendDigitalPassEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, dob, phone, email, pricePaid, cinemaId, isCashier, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!name || !dob || !phone || !email) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const isPendingRequest = body.isPaid === false;

    // Security: Verify Razorpay Signature if it's a paid web request
    if (!isCashier && !isPendingRequest) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json({ error: 'Payment verification failed: Missing parameters' }, { status: 400 });
      }
      
      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (!secret) {
        return NextResponse.json({ error: 'Payment gateway configuration error' }, { status: 500 });
      }

      const generated_signature = crypto
        .createHmac('sha256', secret)
        .update(razorpay_order_id + "|" + razorpay_payment_id)
        .digest('hex');

      if (generated_signature !== razorpay_signature) {
        return NextResponse.json({ error: 'Payment verification failed: Invalid signature' }, { status: 400 });
      }
    }

    const id = uuidv4();
    
    // Dynamically get the base URL from the incoming request so the QR code works in production
    const host = req.headers.get('host') || 'localhost:3000';
    const protocol = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = process.env.BASE_URL || `${protocol}://${host}`;
    const scanUrl = `${baseUrl}/scan?id=${id}`;
    
    // Generate QR code as Data URI
    const qrCodeUrl = await QRCode.toDataURL(scanUrl, {
      color: {
        dark: '#0f1115',  // Dark background for QR
        light: '#ffffff' // White dots
      },
      width: 300,
      margin: 2
    });

    // Fetch the system settings just to be safe if pricePaid isn't sent properly
    const settings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });

    // Get the logged in cashier if this is being generated from the portal
    const { getSession } = await import('@/lib/auth');
    const session = await getSession();

    // Determine the actual cinemaId to use. If cashier generated, use their cinema. Else use the URL one.
    let finalCinemaId = cinemaId || null;
    if (session && session.userId) {
      const user = await prisma.user.findUnique({ where: { id: session.userId } });
      if (user && user.cinemaId) {
        finalCinemaId = user.cinemaId;
      }
    }

    // Calculate expiration date (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    // Create the pass in database
    const pass = await prisma.pass.create({
      data: {
        id,
        name,
        dob: new Date(dob),
        phone,
        email,
        qrCodeUrl,
        totalLimit: 4,
        usesLeft: 4,
        isPaid: isPendingRequest ? false : true, // Set to false if pending
        pricePaid: pricePaid ? Number(pricePaid) : (settings?.price || 449),
        cashierId: session ? session.userId : null,
        cinemaId: finalCinemaId,
        expiresAt
      },
      include: {
        cinema: true
      }
    });

    if (!isPendingRequest) {
      // MOCK: Sending WhatsApp
      console.log(`[MOCK] Sending WhatsApp to ${phone} with digital card for ${name}`);
      const publicUrl = `${baseUrl}/p/${id}`;

      // AUTOMATED EMAIL: Send Digital Card
      await sendDigitalPassEmail(
        email, 
        name, 
        publicUrl, 
        qrCodeUrl, 
        expiresAt,
        pass.cinema?.name || 'Fusion Cinemas'
      );
    }

    return NextResponse.json({ success: true, pass });
  } catch (error) {
    console.error('Error creating pass:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
