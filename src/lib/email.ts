import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

export async function sendDigitalPassEmail(email: string, name: string, publicUrl: string, qrCodeUrl: string, expiresAt: Date, cinemaName: string) {
  if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
    if (process.env.NODE_ENV === 'production') {
      console.error("[EMAIL FAILED] SMTP_EMAIL or SMTP_PASSWORD is not configured in Vercel Environment Variables!");
      return { success: false, error: 'SMTP credentials not configured on Vercel' };
    }
    console.log(`[MOCK EMAIL] To: ${email}`);
    console.log(`[MOCK EMAIL] Subject: Your ${cinemaName} VIP Monthly Pass is Ready!`);
    console.log(`[MOCK EMAIL] Link: ${publicUrl}`);
    return { success: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: true, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_EMAIL.trim(),
      pass: process.env.SMTP_PASSWORD.trim(),
    },
  });

  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
    timeStyle: 'short'
  }).format(expiresAt);

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #111827; padding: 2rem; text-align: center;">
        <h1 style="color: #fbbf24; margin: 0; font-size: 24px;">VIP MEMBER</h1>
        <p style="color: #ffffff; margin-top: 8px;">${cinemaName}</p>
      </div>
      
      <div style="padding: 2rem; background-color: #ffffff;">
        <h2 style="color: #111827; margin-top: 0;">Hello ${name}! 🎬</h2>
        <p style="color: #4b5563; font-size: 16px; line-height: 1.5;">
          Your Monthly VIP Pass payment has been verified. Your digital card is now active and ready to use!
        </p>
        
        <div style="text-align: center; margin: 2rem 0;">
          <a href="${publicUrl}" style="background-color: #fbbf24; color: #000000; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 8px; display: inline-block;">
            View Digital Card
          </a>
        </div>
        
        <div style="background-color: #f3f4f6; padding: 1.5rem; border-radius: 8px; text-align: center;">
          <p style="margin: 0; color: #4b5563; font-size: 14px;"><strong>Valid Until:</strong></p>
          <p style="margin: 4px 0 0 0; color: #111827; font-weight: bold;">${formattedDate}</p>
        </div>
        
        <p style="color: #6b7280; font-size: 14px; margin-top: 2rem; text-align: center;">
          Please present your digital card or QR code at the entrance.<br>
          For any questions, reply to this email or contact the cinema directly.
        </p>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: `"${cinemaName} VIP" <${process.env.SMTP_EMAIL.trim()}>`,
      to: email,
      subject: `Your ${cinemaName} VIP Monthly Pass is Ready!`,
      html: htmlContent,
    });
    console.log(`Email sent: ${info.messageId}`);
    return { success: true };
  } catch (error: any) {
    console.error("Failed to send email:", error);
    return { success: false, error: error.message || 'Unknown SMTP Error' };
  }
}

export async function sendOtpEmail(email: string, otp: string, cinemaName: string) {
  if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
    console.log(`[MOCK OTP EMAIL] To: ${email} | Code: ${otp}`);
    return { success: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: true,
    auth: {
      user: process.env.SMTP_EMAIL.trim(),
      pass: process.env.SMTP_PASSWORD.trim(),
    },
  });

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #111827; padding: 2rem; text-align: center;">
        <h1 style="color: #fbbf24; margin: 0; font-size: 24px;">VERIFY YOUR EMAIL</h1>
        <p style="color: #ffffff; margin-top: 8px;">${cinemaName}</p>
      </div>
      <div style="padding: 2rem; background-color: #ffffff; text-align: center;">
        <p style="color: #4b5563; font-size: 16px;">Here is your verification code for your VIP Pass checkout:</p>
        <div style="background-color: #f3f4f6; margin: 1.5rem auto; padding: 1rem; border-radius: 8px; width: fit-content;">
          <h2 style="color: #111827; font-size: 32px; letter-spacing: 4px; margin: 0;">${otp}</h2>
        </div>
        <p style="color: #6b7280; font-size: 14px;">This code expires in 10 minutes. If you didn't request this, you can ignore this email.</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"${cinemaName}" <${process.env.SMTP_EMAIL.trim()}>`,
      to: email,
      subject: `${otp} is your verification code`,
      html: htmlContent,
    });
    return { success: true };
  } catch (error: any) {
    console.error("Failed to send OTP email:", error);
    return { success: false, error: error.message };
  }
}

export async function sendPassUsageEmail(email: string, name: string, cinemaName: string, movieName: string) {
  if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
    console.log(`[MOCK EMAIL] To: ${email} | Subject: Enjoy the movie!`);
    return { success: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: true,
    auth: {
      user: process.env.SMTP_EMAIL.trim(),
      pass: process.env.SMTP_PASSWORD.trim(),
    },
  });

  const formattedTime = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata'
  }).format(new Date());

  // Template engine: Fetch from database
  let templateStr = "Enjoy your movie!";
  try {
    const greeting = await prisma.movieGreeting.findFirst({
      where: { 
        movieName: {
          equals: movieName.trim(),
          mode: 'insensitive'
        }
      }
    });
    
    if (greeting) {
      templateStr = greeting.message;
    } else {
      const defaultGreeting = await prisma.movieGreeting.findFirst({
        where: { 
          movieName: {
            equals: 'default',
            mode: 'insensitive'
          }
        }
      });
      if (defaultGreeting) {
        templateStr = defaultGreeting.message;
      }
    }
  } catch (dbError) {
    console.error("Failed to fetch custom greeting from database:", dbError);
  }
  
  const parsedGreeting = templateStr
    .replace(/\{\{NAME\}\}/g, name)
    .replace(/\{\{MOVIE\}\}/g, movieName || "the movie")
    .replace(/\{\{TIME\}\}/g, formattedTime);

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #111827; padding: 2rem; text-align: center;">
        <h1 style="color: #fbbf24; margin: 0; font-size: 24px;">WELCOME TO THE MOVIES! 🍿</h1>
        <p style="color: #ffffff; margin-top: 8px;">${cinemaName}</p>
      </div>
      
      <div style="padding: 2rem; background-color: #ffffff;">
        <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin-top: 0;">
          ${parsedGreeting}
        </p>
        
        <p style="color: #6b7280; font-size: 14px; margin-top: 2rem; text-align: center;">
          - The ${cinemaName} Team
        </p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"${cinemaName}" <${process.env.SMTP_EMAIL.trim()}>`,
      to: email,
      subject: `Enjoy your movie at ${cinemaName}! 🍿`,
      html: htmlContent,
    });
    return { success: true };
  } catch (error: any) {
    console.error("Failed to send usage email:", error);
    return { success: false, error: error.message };
  }
}

export async function sendRenewalPromptEmail(email: string, name: string, cinemaName: string, passId: string, publicUrl: string) {
  if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
    console.log(`[MOCK EMAIL] To: ${email} | Subject: Time to Renew Your ${cinemaName} Pass!`);
    return { success: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: true,
    auth: {
      user: process.env.SMTP_EMAIL.trim(),
      pass: process.env.SMTP_PASSWORD.trim(),
    },
  });

  const renewUrl = `${publicUrl}/renew`;

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #111827; padding: 2rem; text-align: center;">
        <h1 style="color: #fbbf24; margin: 0; font-size: 24px;">TIME TO RENEW! ⏳</h1>
        <p style="color: #ffffff; margin-top: 8px;">${cinemaName}</p>
      </div>
      
      <div style="padding: 2rem; background-color: #ffffff;">
        <h2 style="color: #111827; margin-top: 0;">Hi ${name},</h2>
        <p style="color: #4b5563; font-size: 16px; line-height: 1.5;">
          We hope you've been enjoying your VIP Monthly Pass! 
          <br><br>
          You have just used the last available movie ticket on your current pass. To keep enjoying VIP benefits without losing your permanent card, you can easily renew it right now!
        </p>
        
        <div style="text-align: center; margin: 2rem 0;">
          <a href="${renewUrl}" style="background-color: #fbbf24; color: #000000; padding: 14px 28px; text-decoration: none; font-weight: bold; font-size: 16px; border-radius: 8px; display: inline-block;">
            Renew My Pass
          </a>
        </div>
        
        <p style="color: #6b7280; font-size: 14px; margin-top: 2rem; text-align: center;">
          By renewing, your existing digital card will instantly reactivate with 4 new movies and a fresh 30-day expiration date!<br><br>
          - The ${cinemaName} Team
        </p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"${cinemaName}" <${process.env.SMTP_EMAIL.trim()}>`,
      to: email,
      subject: `Time to Renew Your ${cinemaName} Pass! ⏳`,
      html: htmlContent,
    });
    return { success: true };
  } catch (error: any) {
    console.error("Failed to send renewal email:", error);
    return { success: false, error: error.message };
  }
}
