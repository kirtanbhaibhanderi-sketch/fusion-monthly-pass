import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

import { v4 as uuidv4 } from 'uuid';
import { sendDigitalPassEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, dob, phone, email, pricePaid, cinemaId, isCashier, razorpay_order_id, razorpay_payment_id, razorpay_signature, customLimit, paymentMethod } = body;

    if (!name || !dob || !phone || !email) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const isPendingRequest = body.isPaid === false;
    
    // Determine paymentMethod string cleanly
    let finalPaymentMethod = paymentMethod || (isCashier ? (isPendingRequest ? 'ONLINE_PENDING' : 'UPI_SOUNDBOX') : 'RAZORPAY_ONLINE');
    if (isCashier) {
      if (paymentMethod === 'CASH') {
        finalPaymentMethod = 'CASH';
      } else if (paymentMethod === 'COMPLIMENTARY' || Number(pricePaid) === 0) {
        finalPaymentMethod = 'COMPLIMENTARY';
      } else if (paymentMethod === 'UPI_SOUNDBOX' || paymentMethod === 'SOUNDBOX') {
        finalPaymentMethod = 'UPI_SOUNDBOX';
      }
    }
    
    // Feature: Duplicate Pass Prevention (Permanence)
    // Ensure customers maintain a single, permanent digital card ID and force them into the automated renewal workflow.
    const existingPass = await prisma.pass.findFirst({
      where: {
        OR: [
          { email: email },
          { phone: phone }
        ]
      }
    });

    if (existingPass) {
      return NextResponse.json(
        { error: 'A digital card is already registered to this email or phone number. Please renew the existing card instead.' }, 
        { status: 400 }
      );
    }
    
    const { getSession } = await import('@/lib/auth');
    const session = await getSession();

    // Security: Validate cashier authorization
    if (isCashier) {
      if (!session || !['CASHIER', 'ADMIN', 'OWNER'].includes(session.role)) {
        return NextResponse.json({ error: 'Unauthorized: Cashier session required' }, { status: 401 });
      }
    }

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
    
    // Dynamically get the base URL from the incoming request so the QR code works in production without requiring BASE_URL env var
    const host = req.headers.get('host') || 'fusion-monthly-pass.vercel.app';
    const protocol = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = process.env.BASE_URL || `${protocol}://${host}`;
    const scanUrl = `${baseUrl}/scan?id=${id}`;
    
    // Determine the actual cinemaId and cashierUsername to use.
    let finalCinemaId = cinemaId || null;
    let cashierUsername: string | null = null;
    if (session && session.userId) {
      const user = await prisma.user.findUnique({ where: { id: session.userId } });
      if (user) {
        if (user.cinemaId) finalCinemaId = user.cinemaId;
        cashierUsername = user.username;
      }
    }

    // Calculate expiration date based on environment configuration (default 30 days)
    const expiresAt = new Date();
    const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
    const validityDays = sysSettings?.passValidityDays ?? 30;
    expiresAt.setDate(expiresAt.getDate() + validityDays);

    // Fetch Cinema or Global Settings for fallback price
    let targetPrice = 449;
    if (finalCinemaId) {
      const cinema = await prisma.cinema.findUnique({ where: { id: finalCinemaId }, select: { price: true } });
      if (cinema && cinema.price !== null && cinema.price !== undefined) {
        targetPrice = cinema.price;
      }
    } else {
      const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
      if (sysSettings && sysSettings.price !== null && sysSettings.price !== undefined) {
        targetPrice = sysSettings.price;
      }
    }

    const calculatedPricePaid = paymentMethod === 'COMPLIMENTARY' ? 0 : (pricePaid !== undefined && pricePaid !== null ? Number(pricePaid) : targetPrice);

    // Determine the totalLimit
    let assignedLimit = 4;
    if (isCashier && calculatedPricePaid === 0 && customLimit) {
      assignedLimit = Number(customLimit);
    }

    const parsedDob = new Date(dob);
    if (isNaN(parsedDob.getTime())) {
      return NextResponse.json({ error: 'Invalid Date of Birth format' }, { status: 400 });
    }

    // Create the pass in database
    const pass = await prisma.pass.create({
      data: {
        id,
        name,
        dob: parsedDob,
        phone,
        email,
        qrCodeUrl: scanUrl,
        totalLimit: assignedLimit,
        usesLeft: assignedLimit,
        isPaid: isPendingRequest ? false : true, // Set to false if pending
        pricePaid: calculatedPricePaid,
        paymentMethod: finalPaymentMethod,
        cashierId: session ? session.userId : null,
        cashierName: cashierUsername,
        cinemaId: finalCinemaId,
        expiresAt
      },
      include: {
        cinema: true
      }
    });

    if (!isPendingRequest) {
      await prisma.transactionHistory.create({
        data: {
          passId: id,
          customerName: name,
          customerPhone: phone,
          customerEmail: email,
          type: 'NEW_PASS',
          amount: calculatedPricePaid,
          paymentMethod: finalPaymentMethod,
          cashierId: session ? session.userId : null,
          cashierName: cashierUsername,
          razorpayOrderId: razorpay_order_id || `CASHIER_${finalPaymentMethod}`,
          razorpayPaymentId: razorpay_payment_id || null
        }
      }).catch(err => console.error('Failed to create transaction record:', err));
    }

    let emailSent = false;
    let emailError = 'Unknown error';
    if (!isPendingRequest) {
      console.log(`[MOCK] Sending WhatsApp to ${phone} with digital card for ${name}`);
      const publicUrl = `${baseUrl}/p/${id}`;

      try {
        const emailResult = await sendDigitalPassEmail(
          email, 
          name, 
          publicUrl, 
          scanUrl, 
          expiresAt,
          pass.cinema?.name || 'Fusion Cinemas'
        );
        emailSent = emailResult.success;
        if (!emailResult.success) {
          emailError = emailResult.error || 'Failed to send';
        }
      } catch (emailErr: any) {
        console.error('Failed to send verification email for Cashier generation:', emailErr);
        emailError = emailErr.message || 'System crash during email send';
      }
    }

    return NextResponse.json({ success: true, pass, emailSent, emailError });
  } catch (error: any) {
    console.error('Error creating pass:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
