import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      pricePaid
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
        // Mock testing
    } else if (!key_secret && !razorpay_order_id.startsWith('order_mock_')) {
      return NextResponse.json({ error: 'Server misconfiguration: Keys missing' }, { status: 500 });
    }

    // Check if pass exists
    const existingPass = await prisma.pass.findUnique({
      where: { id }
    });

    if (!existingPass) {
      return NextResponse.json({ error: 'Pass not found' }, { status: 404 });
    }

    // Extend expiration by 30 days from either NOW (if already expired) or from the CURRENT expiration (if renewing early)
    const now = new Date();
    let newExpiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    // If it hasn't expired yet, extend it from the existing expiration date
    if (existingPass.expiresAt && existingPass.expiresAt > now) {
      newExpiresAt = new Date(existingPass.expiresAt.getTime() + 30 * 24 * 60 * 60 * 1000);
    }

    // Update the pass
    const updatedPass = await prisma.pass.update({
      where: { id },
      data: {
        usesLeft: existingPass.totalLimit, // Reset uses to total limit
        expiresAt: newExpiresAt,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        updatedAt: new Date(),
        transactions: {
          create: {
            type: 'RENEWAL',
            amount: pricePaid !== undefined ? Number(pricePaid) : existingPass.pricePaid,
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id || null,
          }
        }
      }
    });

    return NextResponse.json({ success: true, pass: updatedPass });
  } catch (error: any) {
    console.error('Renew Verification Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
