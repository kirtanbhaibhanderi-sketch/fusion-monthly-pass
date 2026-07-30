export async function GET() { 
  return Response.json({ 
    smtp: {
      hasHost: !!process.env.SMTP_HOST,
      hostValue: process.env.SMTP_HOST || 'NOT SET',
      hasPort: !!process.env.SMTP_PORT,
      portValue: process.env.SMTP_PORT || 'NOT SET',
      hasEmail: !!process.env.SMTP_EMAIL,
      emailPreview: process.env.SMTP_EMAIL ? process.env.SMTP_EMAIL.substring(0, 5) + '...' : 'NOT SET',
      hasPassword: !!process.env.SMTP_PASSWORD,
    },
    other: {
      hasRazorpayKey: !!process.env.RAZORPAY_KEY_ID,
      hasDatabaseUrl: !!process.env.DATABASE_URL,
    }
  }); 
}
