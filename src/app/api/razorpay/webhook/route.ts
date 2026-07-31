import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { sendDigitalPassEmail } from '@/lib/email';

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
      console.error('Webhook Error: RAZORPAY_WEBHOOK_SECRET is not configured');
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    if (!signature) {
      return NextResponse.json({ error: 'Missing Razorpay signature' }, { status: 400 });
    }

    // Verify Signature
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    if (expectedSignature !== signature) {
      console.error('Webhook Error: Invalid signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const body = JSON.parse(rawBody);

    // Process both order.paid and payment.captured events
    if (body.event === 'order.paid' || body.event === 'payment.captured') {
      const order = body.payload.order?.entity || body.payload.payment?.entity?.order_id;
      const payment = body.payload.payment?.entity;
      
      // If it's a payment.captured event without full order details embedded, we rely on the notes from the payment entity
      const notes = order?.notes || payment?.notes || {};

      const razorpayOrderId = order?.id || payment?.order_id || 'unknown_order';
      const razorpayPaymentId = payment?.id || null;

      // Ensure notes exist (they contain the pass data)
      if (!notes.name || !notes.email) {
        console.error('Webhook Error: Missing passData in order notes', notes);
        return NextResponse.json({ status: 'ok', message: 'Ignored: No customer data in notes' });
      }

      // Idempotency Check: Prevent duplicate pass creation if webhook fires twice
      const existingPass = await prisma.pass.findFirst({
        where: { razorpayOrderId: razorpayOrderId }
      });

      if (existingPass) {
        console.log(`Webhook: Pass for order ${razorpayOrderId} already exists. Ignoring.`);
        return NextResponse.json({ status: 'ok', message: 'Already processed' });
      }

      console.log(`Webhook: Creating pass for order ${razorpayOrderId}...`);

      // Create the new Pass
      const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
      const validityDays = sysSettings?.passValidityDays ?? 30;
      const msOffset = validityDays * 24 * 60 * 60 * 1000;

      const newPass = await prisma.pass.create({
        data: {
          name: notes.name,
          dob: new Date(notes.dob),
          phone: notes.phone,
          email: notes.email,
          isPaid: true,
          pricePaid: Number(order.amount) / 100, // Amount is in paise, convert to INR
          paymentMethod: 'RAZORPAY',
          cinemaId: notes.cinemaId || null,
          razorpayOrderId: razorpayOrderId,
          razorpayPaymentId: razorpayPaymentId,
          totalLimit: 4,
          usesLeft: 4,
          expiresAt: new Date(Date.now() + msOffset),
          transactions: {
            create: {
              type: 'NEW_PASS',
              amount: Number(order.amount) / 100,
              paymentMethod: 'RAZORPAY',
              customerName: notes.name,
              customerPhone: notes.phone,
              customerEmail: notes.email,
              razorpayOrderId: razorpayOrderId,
              razorpayPaymentId: razorpayPaymentId,
            }
          }
        },
        include: { cinema: true }
      });

      // Send the email
      try {
        const publicUrl = `https://${req.headers.get('host') || 'fusion-cinemas.vercel.app'}/p/${newPass.id}`;
        const expiresAt = new Date(newPass.createdAt.getTime() + msOffset);
        const cinemaName = newPass.cinema ? newPass.cinema.name : 'Fusion Cinemas';
        
        await sendDigitalPassEmail(
          newPass.email,
          newPass.name,
          publicUrl,
          publicUrl, 
          expiresAt,
          cinemaName
        );
        console.log(`Webhook: Email sent for pass ${newPass.id}`);
      } catch (emailErr) {
        console.error('Webhook Error: Failed to send email:', emailErr);
      }
    }

    return NextResponse.json({ status: 'ok' });
  } catch (error: any) {
    console.error('Webhook Exception:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
