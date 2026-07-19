export async function GET() { 
  return Response.json({ 
    hasEmail: !!process.env.SMTP_EMAIL, 
    hasPass: !!process.env.SMTP_PASSWORD, 
    email: process.env.SMTP_EMAIL || 'none' 
  }); 
}
