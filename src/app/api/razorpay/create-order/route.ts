import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { amount, currency = 'INR', cinemaId, passData } = await req.json();

    if (!amount) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }

    // Strict Unique Enforcement: Block checkout if email or phone is already registered
    if (passData?.email || passData?.phone) {
      const existingPass = await prisma.pass.findFirst({
        where: {
          OR: [
            ...(passData?.email ? [{ email: passData.email }] : []),
            ...(passData?.phone ? [{ phone: passData.phone }] : [])
          ]
        }
      });

      if (existingPass) {
        return NextResponse.json({ error: 'An active pass already exists with this email or phone number. Please renew your existing pass instead of buying a new one.' }, { status: 400 });
      }
    }

    // IMPORTANT: If RAZORPAY_KEY_ID or SECRET is not set, we return a mock order for testing UI.
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    // IMPORTANT: Razorpay requires a minimum transaction amount of 100 paise (₹1.00) in India.
    const amountInPaise = Math.max(100, Math.round(amount * 100));

    if (!key_id || !key_secret) {
      // Mock mode for when API keys are not yet approved by Razorpay
      console.log('WARNING: Razorpay keys not found in .env. Returning mock order.');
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

    // Razorpay amount is in smallest currency unit (paise - must be an integer)
    const options = {
      amount: amountInPaise,
      currency,
      receipt: 'receipt_' + Math.random().toString(36).substring(7),
      payment_capture: 1, // Auto capture
      notes: {
        name: passData?.name || '',
        email: passData?.email || '',
        phone: passData?.phone || '',
        dob: passData?.dob || '',
        cinemaId: cinemaId || '',
      }
    };

    const order = await razorpay.orders.create(options);
    
    return NextResponse.json(order);
  } catch (error: any) {
    console.error('Razorpay Create Order Error:', error);
    const errorMessage = error?.error?.description || error?.message || 'Failed to initialize payment';
    return NextResponse.json({ error: errorMessage }, { status: 400 });
  }
}
