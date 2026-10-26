import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

import { getSession } from '@/lib/auth';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    const { id } = await params;
    const body = await req.json();
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      pricePaid
    } = body;

    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    // Verify signature
    const isMockOrder = razorpay_order_id && razorpay_order_id.startsWith('order_mock_');
    if (isMockOrder) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Mock renewals are strictly forbidden in production.' }, { status: 403 });
      }
    } else {
      if (!key_secret) {
        return NextResponse.json({ error: 'Server misconfiguration: Payment keys missing' }, { status: 500 });
      }
      const bodyString = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', key_secret)
        .update(bodyString.toString())
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        return NextResponse.json({ error: 'Invalid Payment Signature' }, { status: 400 });
      }
    }

    // Check if pass exists
    const existingPass = await prisma.pass.findUnique({
      where: { id }
    });

    if (!existingPass) {
      return NextResponse.json({ error: 'Pass not found' }, { status: 404 });
    }

    // Extend expiration by configured days from either NOW (if already expired) or from the CURRENT expiration (if renewing early)
    const now = new Date();
    const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
    const validityDays = sysSettings?.passValidityDays ?? 30;
    const msOffset = validityDays * 24 * 60 * 60 * 1000;
    
    let newExpiresAt = new Date(now.getTime() + msOffset);
    
    // If it hasn't expired yet, extend it from the existing expiration date and roll over any remaining tickets!
    let newUsesLeft = existingPass.totalLimit;
    
    if (existingPass.expiresAt && existingPass.expiresAt > now) {
      newExpiresAt = new Date(existingPass.expiresAt.getTime() + msOffset);
      
      // Roll over any remaining balance since they renewed before expiration
      if (existingPass.usesLeft > 0) {
        newUsesLeft = existingPass.usesLeft + existingPass.totalLimit;
      }
    }

    // Update the pass
    const updatedPass = await prisma.pass.update({
      where: { id },
      data: {
        usesLeft: newUsesLeft,
        expiresAt: newExpiresAt,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        updatedAt: new Date(),
        transactions: {
          create: {
            type: 'RENEWAL',
            customerName: existingPass.name,
            customerPhone: existingPass.phone,
            customerEmail: existingPass.email,
            amount: pricePaid !== undefined ? Number(pricePaid) : existingPass.pricePaid,
            paymentMethod: 'RAZORPAY',
            cashierId: session ? session.userId : null,
            cashierName: session ? session.username : null,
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
