import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    
    // Fetch the pass and its associated cinema to get the current price
    const pass = await prisma.pass.findUnique({
      where: { id },
      include: { cinema: true }
    });

    if (!pass) {
      return NextResponse.json({ error: 'Pass not found' }, { status: 404 });
    }

    const isExpired = pass.expiresAt && new Date(pass.expiresAt) < new Date();
    const isExhausted = pass.usesLeft <= 0;

    // Strictly block early renewals to prevent ticket hoarding and accidental forfeiture
    if (!isExpired && !isExhausted) {
      return NextResponse.json({ error: 'Your digital card is still active and has tickets remaining. You cannot renew it until your tickets are fully used or the pass naturally expires.' }, { status: 400 });
    }

    // Determine price (Cinema price or fallback to system settings)
    let amount = pass.cinema?.price;
    let currency = pass.cinema?.currency || 'INR';

    if (!amount) {
      const settings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
      amount = settings?.price || 449;
      currency = settings?.currency || 'INR';
    }

    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    // IMPORTANT: Razorpay requires a minimum transaction amount of 100 paise (₹1.00) in India.
    const amountInPaise = Math.max(100, Math.round(amount * 100));

    if (!key_id || !key_secret) {
      // Mock mode
      console.log('WARNING: Razorpay keys not found in .env. Returning mock order for renewal.');
      return NextResponse.json({
        id: 'order_mock_' + Math.random().toString(36).substring(7),
        amount: amountInPaise,
        currency,
        status: 'created',
      });
    }

    const razorpay = new Razorpay({
      key_id,
      key_secret,
    });

    const options = {
      amount: amountInPaise,
      currency,
      receipt: 'renew_' + pass.id.substring(0, 10) + '_' + Math.random().toString(36).substring(7),
      payment_capture: 1, // Auto capture
    };

    const order = await razorpay.orders.create(options);
    
    // Return both order details and standard pass settings for the frontend checkout
    return NextResponse.json({
      order,
      price: amount,
      cinemaName: pass.cinema?.name || 'Fusion Cinemas',
      passDetails: pass
    });
  } catch (error: any) {
    console.error('Razorpay Renew Order Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
