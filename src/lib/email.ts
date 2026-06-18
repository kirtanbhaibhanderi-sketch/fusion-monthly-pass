import nodemailer from 'nodemailer';

// Configure the SMTP transport using environment variables
// By default, it will fall back to Ethereal Mail for local testing if env vars are missing
export const sendDigitalPassEmail = async (
  toEmail: string,
  customerName: string,
  publicPassUrl: string,
  qrCodeDataUrl: string,
  expiresAt?: Date | null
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

    const expiryText = expiresAt 
      ? `<p style="margin: 5px 0 0 0; color: #fbbf24; font-size: 14px; font-weight: bold;">Valid Thru: ${new Date(expiresAt).toLocaleDateString()}</p>` 
      : '';

    const htmlContent = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f1115; padding: 2rem; border-radius: 12px; color: #ffffff;">
        
        <h1 style="color: #ffffff; text-align: center; margin-bottom: 5px;">Welcome to the Cinema, ${customerName}! 🎬</h1>
        <p style="font-size: 16px; color: #9ca3af; text-align: center; margin-top: 0; margin-bottom: 30px;">Your Monthly Pass is ready to use.</p>
        
        <!-- The Premium Ticket Design -->
        <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 2px solid #fbbf24; border-radius: 20px; padding: 2rem; text-align: center; max-width: 400px; margin: 0 auto; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
          
          <div style="color: #fbbf24; font-size: 12px; letter-spacing: 3px; text-transform: uppercase; font-weight: bold; margin-bottom: 5px;">
            VIP Member
          </div>
          <h2 style="margin: 0; color: #ffffff; font-size: 28px; text-transform: uppercase; letter-spacing: 2px;">MONTHLY PASS</h2>
          
          <div style="margin: 20px 0;">
            <div style="background: #ffffff; padding: 15px; border-radius: 16px; display: inline-block;">
              <img src="${qrCodeDataUrl}" alt="Your Digital Pass QR Code" style="width: 220px; height: 220px; display: block;" />
            </div>
          </div>
          
          <h3 style="margin: 0; font-size: 22px; color: #ffffff;">${customerName}</h3>
          <p style="margin: 5px 0 0 0; color: #9ca3af; font-size: 14px;">Present this card at the entrance.</p>
          ${expiryText}
        </div>

        <!-- The Action Buttons -->
        <div style="text-align: center; margin-top: 40px;">
          <p style="color: #e0e6ed; font-size: 16px; margin-bottom: 20px;">Want to save this to your phone or share it?</p>
          <a href="${publicPassUrl}" style="background: #6366f1; color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 8px; font-size: 18px; font-weight: bold; display: inline-block; box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);">
            Download & Share Card
          </a>
        </div>
        
        <div style="text-align: center; margin-top: 40px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 20px;">
          <p style="color: #6b7280; font-size: 12px; margin: 0;">
            Thank you for choosing Fusion Cinemas!<br>
            Please keep your QR code secure.
          </p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: \`"Fusion Cinemas VIP" <\${process.env.EMAIL_USER || 'no-reply@cinema.com'}>\`,
      to: toEmail,
      subject: '🎟️ Your VIP Monthly Pass',
      html: htmlContent,
    });

    console.log(\`[Email] Message sent to \${toEmail}: \${info.messageId}\`);
    
    // Log ethereal test link if using fallback
    if (!process.env.EMAIL_USER) {
      console.log(\`[Email] Preview Test URL: \${nodemailer.getTestMessageUrl(info)}\`);
    }

    return true;
  } catch (error) {
    console.error('[Email] Failed to send email:', error);
    return false;
  }
};
