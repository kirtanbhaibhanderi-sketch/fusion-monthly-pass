import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      passData // { name, dob, phone, email, cinemaId, pricePaid }
    } = body;

    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    // Verify signature if keys are present and it's not a mock order
    if (key_secret && !razorpay_order_id.startsWith('order_mock_')) {
      const bodyString = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', key_secret)
        .update(bodyString.toString())
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        return NextResponse.json({ error: 'Invalid Payment Signature' }, { status: 400 });
      }
    } else if (key_secret && razorpay_order_id.startsWith('order_mock_')) {
        // Allow mock orders if keys are present but mock was generated (shouldn't happen in prod)
    } else if (!key_secret && !razorpay_order_id.startsWith('order_mock_')) {
      return NextResponse.json({ error: 'Server misconfiguration: Keys missing' }, { status: 500 });
    }

    // Payment Verified (or mocked). Create the Pass!
    const { name, dob, phone, email, cinemaId, pricePaid } = passData;

    const newPass = await prisma.pass.create({
      data: {
        name,
        dob: new Date(dob),
        phone,
        email,
        isPaid: true,
        pricePaid: Number(pricePaid) || 0,
        cinemaId: cinemaId || null,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        totalLimit: 4,
        usesLeft: 4,
      }
    });

    return NextResponse.json({ success: true, pass: newPass });

  } catch (error: any) {
    console.error('Razorpay Verify Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
