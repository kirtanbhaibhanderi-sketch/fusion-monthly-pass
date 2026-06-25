import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createMagicLinkToken } from '@/lib/customerAuth';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Check if the customer exists in our database
    const customerPasses = await prisma.pass.findMany({
      where: { email },
    });

    if (customerPasses.length === 0) {
      return NextResponse.json({ error: 'No passes found for this email address.' }, { status: 404 });
    }

    const token = await createMagicLinkToken(email);

    // Dynamically get the base URL
    const host = req.headers.get('host') || 'localhost:3000';
    const protocol = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = process.env.BASE_URL || `${protocol}://${host}`;
    const magicLink = `${baseUrl}/api/customer/verify?token=${token}`;

    if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
      console.log(`[MOCK EMAIL] To: ${email}`);
      console.log(`[MOCK EMAIL] Subject: Your Cinema Dashboard Login Link`);
      console.log(`[MOCK EMAIL] Link: ${magicLink}`);
      return NextResponse.json({ success: true, message: 'Magic link generated (check console).' });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #111827; padding: 2rem; text-align: center;">
          <h1 style="color: #fbbf24; margin: 0; font-size: 24px;">Customer Dashboard</h1>
        </div>
        
        <div style="padding: 2rem; background-color: #ffffff;">
          <h2 style="color: #111827; margin-top: 0;">Login Request</h2>
          <p style="color: #4b5563; font-size: 16px; line-height: 1.5;">
            Click the button below to securely log into your cinema pass dashboard. This link will expire in 15 minutes.
          </p>
          
          <div style="text-align: center; margin: 2rem 0;">
            <a href="${magicLink}" style="background-color: #fbbf24; color: #000000; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 8px; display: inline-block;">
              Secure Login
            </a>
          </div>
          
          <p style="color: #6b7280; font-size: 14px; margin-top: 2rem; text-align: center;">
            If you did not request this email, please ignore it.
          </p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Cinema VIP System" <${process.env.SMTP_EMAIL}>`,
      to: email,
      subject: `Your Secure Login Link`,
      html: htmlContent,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error generating magic link:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
