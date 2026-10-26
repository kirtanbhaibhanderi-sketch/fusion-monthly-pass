import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
  }

  const url = new URL(req.url);
  const email = url.searchParams.get('email');

  if (!email) {
    return NextResponse.json({ error: 'Please provide an ?email= parameter' }, { status: 400 });
  }

  const smtpEmail = process.env.SMTP_EMAIL?.trim();
  const smtpPassword = process.env.SMTP_PASSWORD?.trim();

  if (!smtpEmail || !smtpPassword) {
    return NextResponse.json({ error: 'SMTP credentials missing from environment variables' }, { status: 500 });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '465'),
      secure: true,
      auth: {
        user: smtpEmail,
        pass: smtpPassword,
      },
    });

    // Test connection first
    await transporter.verify();

    // Send test email
    const info = await transporter.sendMail({
      from: `"Fusion Cinemas Test" <${smtpEmail}>`,
      to: email,
      subject: 'SMTP Diagnostics Test',
      html: '<p>If you are reading this, your SMTP configuration is perfectly fine!</p>',
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Email sent successfully!', 
      messageId: info.messageId,
      config: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '465'),
        user: smtpEmail
      }
    });

  } catch (error: any) {
    console.error('SMTP Diagnostics Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message, 
      code: error.code,
      command: error.command 
    }, { status: 500 });
  }
}
