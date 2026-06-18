import nodemailer from 'nodemailer';

// Configure the SMTP transport using environment variables
// By default, it will fall back to Ethereal Mail for local testing if env vars are missing
export const sendDigitalPassEmail = async (
  toEmail: string,
  customerName: string,
  passUrl: string,
  qrCodeDataUrl: string
) => {
  try {
    let transporter;

    // Use Gmail SMTP if configured
    if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD, // Must be an App Password
        },
      });
    } else {
      // Fallback to test account (Ethereal) if no credentials provided
      console.log('[Email] No SMTP credentials found. Using test ethereal account.');
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1e2128; color: #ffffff; padding: 2rem; border-radius: 12px;">
        <h1 style="color: #6366f1; text-align: center;">Welcome to the Cinema, ${customerName}! 🎬</h1>
        <p style="font-size: 16px; color: #e0e6ed;">Your Monthly Pass has been successfully generated.</p>
        
        <div style="background: #2d313b; padding: 1.5rem; border-radius: 8px; text-align: center; margin: 2rem 0;">
          <p style="font-size: 18px; font-weight: bold; margin-bottom: 1rem; color: #ffffff;">Your Digital Card</p>
          <img src="${qrCodeDataUrl}" alt="Your Digital Pass QR Code" style="background: white; padding: 10px; border-radius: 8px; max-width: 250px;" />
          <p style="margin-top: 1rem; color: #9ca3af; font-size: 14px;">Present this QR code at the cinema entrance.</p>
        </div>

        <div style="text-align: center; margin-top: 2rem;">
          <a href="${passUrl}" style="background: #6366f1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; display: inline-block;">View Live Pass</a>
        </div>
        
        <p style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 3rem;">
          Thank you for choosing our cinema! Enjoy your movies.
        </p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: `"Cinema Box Office" <${process.env.EMAIL_USER || 'no-reply@cinema.com'}>`,
      to: toEmail,
      subject: '🎟️ Your Monthly Cinema Pass is Here!',
      html: htmlContent,
    });

    console.log(`[Email] Message sent to ${toEmail}: ${info.messageId}`);
    
    // Log ethereal test link if using fallback
    if (!process.env.EMAIL_USER) {
      console.log(`[Email] Preview Test URL: ${nodemailer.getTestMessageUrl(info)}`);
    }

    return true;
  } catch (error) {
    console.error('[Email] Failed to send email:', error);
    return false;
  }
};
