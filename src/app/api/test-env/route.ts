export async function GET() { 
  return Response.json({ 
    hasSmtpEmail: !!process.env.SMTP_EMAIL, 
    hasSmtpPass: !!process.env.SMTP_PASSWORD, 
    emailTrimmed: (process.env.SMTP_EMAIL || '').trim(), 
    hasRazorpayKey: !!process.env.RAZORPAY_KEY_ID,
    hasRazorpaySecret: !!process.env.RAZORPAY_KEY_SECRET,
    hasWebhookSecret: !!process.env.RAZORPAY_WEBHOOK_SECRET,
    hasDatabaseUrl: !!process.env.DATABASE_URL
  }); 
}
