import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

    if (!key_id || !key_secret || key_id === 'rzp_test_5xX1BfX9a3X5z0') {
      // Mock mode for when API keys are not yet approved by Razorpay
      console.log('WARNING: Razorpay keys not found or invalid in .env. Returning mock order.');
      return NextResponse.json({
        id: 'order_mock_' + Math.random().toString(36).substring(7),
        amount: amount * 100,
        currency,
        status: 'created',
      });
    }

    const razorpay = new Razorpay({
      key_id,
      key_secret,
    });

    // Razorpay amount is in smallest currency unit (paise)
    const options = {
      amount: amount * 100,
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
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
