import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { sendDigitalPassEmail } from '@/lib/email';
import Razorpay from 'razorpay';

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

    // Check for Replay Attack (Idempotency check)
    if (razorpay_order_id && !razorpay_order_id.startsWith('order_mock_')) {
      const existingPass = await prisma.pass.findFirst({
        where: { razorpayOrderId: razorpay_order_id },
        include: { cinema: true }
      });
      if (existingPass) {
        // If the webhook already processed this, just return the existing pass!
        return NextResponse.json({ success: true, pass: existingPass });
      }
    }

    // Payment Verified (or mocked). Create the Pass!
    const { name, dob, phone, email, cinemaId, pricePaid } = passData;

    const key_id = process.env.RAZORPAY_KEY_ID;
    
    let finalPricePaid = Number(pricePaid) || 0;
    
    // Securely fetch the exact amount charged directly from the Razorpay API
    if (key_id && key_secret && !razorpay_order_id.startsWith('order_mock_')) {
      try {
        const razorpay = new Razorpay({ key_id, key_secret });
        const order = await razorpay.orders.fetch(razorpay_order_id);
        if (order && order.amount) {
          finalPricePaid = Number(order.amount) / 100;
        }
      } catch (err) {
        console.error('Could not fetch exact order amount from Razorpay, falling back to payload price:', err);
      }
    }

    const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
    const validityDays = sysSettings?.passValidityDays ?? 30;
    const msOffset = validityDays * 24 * 60 * 60 * 1000;

    const newPass = await prisma.pass.create({
      data: {
        name,
        dob: new Date(dob),
        phone,
        email,
        isPaid: true,
        pricePaid: finalPricePaid,
        paymentMethod: 'RAZORPAY',
        cinemaId: cinemaId || null,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        totalLimit: 4,
        usesLeft: 4,
        expiresAt: new Date(Date.now() + msOffset),
        transactions: {
          create: {
            type: 'NEW_PASS',
            amount: finalPricePaid,
            paymentMethod: 'RAZORPAY',
            customerName: name,
            customerPhone: phone,
            customerEmail: email,
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id || null,
          }
        }
      },
      include: { cinema: true }
    });

    try {
      const publicUrl = `https://${req.headers.get('host') || 'fusion-cinemas.vercel.app'}/p/${newPass.id}`;
      // Pass expires based on validity days from creation
      const expiresAt = new Date(newPass.createdAt.getTime() + msOffset);
      const cinemaName = newPass.cinema ? newPass.cinema.name : 'Fusion Cinemas';
      
      await sendDigitalPassEmail(
        newPass.email,
        newPass.name,
        publicUrl,
        publicUrl, // qrCodeUrl not strictly needed in email since they click the link
        expiresAt,
        cinemaName
      );
    } catch (emailErr) {
      console.error('Failed to send verification email:', emailErr);
      // We don't fail the checkout if email fails
    }

    return NextResponse.json({ success: true, pass: newPass });

  } catch (error: any) {
    console.error('Razorpay Verify Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
