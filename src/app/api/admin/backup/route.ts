import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { sendBackupEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const cronSecret = searchParams.get('cron_secret');
    const sendEmail = searchParams.get('send_email') === 'true';

    // Allow authentication via session OR cron secret
    const session = await getSession();
    const isCron = cronSecret && cronSecret === (process.env.CRON_SECRET || 'fusion_backup_secret_2026');
    const isAdmin = session && (session.role === 'ADMIN' || session.role === 'OWNER');

    if (!isAdmin && !isCron) {
      return NextResponse.json({ error: 'Unauthorized backup request' }, { status: 401 });
    }

    console.log('📦 Generating full system & database backup snapshot...');

    // Fetch all database tables
    const [cinemas, users, passes, transactions, usageLogs, settings, greetings, pages] = await Promise.all([
      prisma.cinema.findMany(),
      prisma.user.findMany({ select: { id: true, username: true, email: true, role: true, cinemaId: true, createdAt: true, passwordHash: true } }),
      prisma.pass.findMany(),
      prisma.transactionHistory.findMany(),
      prisma.usageLog.findMany(),
      prisma.systemSettings.findMany(),
      prisma.movieGreeting.findMany(),
      prisma.contentPage.findMany()
    ]);

    const backupDate = new Date().toISOString().split('T')[0];
    const filename = `fusion_disaster_backup_${backupDate}.json`;

    const backupPayload = {
      meta: {
        title: 'Fusion Cinemas Full Platform Backup',
        version: '1.0.0',
        generatedAt: new Date().toISOString(),
        backupDateIST: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        githubRepo: 'https://github.com/kirtanbhaibhanderi-sketch/fusion-monthly-pass',
        counts: {
          cinemas: cinemas.length,
          users: users.length,
          passes: passes.length,
          transactions: transactions.length,
          usageLogs: usageLogs.length,
          settings: settings.length
        }
      },
      tables: {
        cinemas,
        users,
        passes,
        transactions,
        usageLogs,
        settings,
        greetings,
        pages
      }
    };

    // If requested to send via email OR triggered via cron job
    if (sendEmail || isCron) {
      const targetEmail = process.env.ADMIN_BACKUP_EMAIL || settings[0]?.supportEmail || 'kirtanbhaibhanderi@gmail.com';
      console.log(`📧 Emailing backup snapshot attachment to ${targetEmail}...`);
      const emailResult = await sendBackupEmail(targetEmail, backupPayload, filename);
      
      if (emailResult.success) {
        return NextResponse.json({
          success: true,
          message: `Disaster backup successfully generated and emailed to ${targetEmail}!`,
          filename,
          meta: backupPayload.meta
        });
      } else {
        return NextResponse.json({
          success: false,
          error: `Backup generated but failed to send email: ${emailResult.error}`,
          filename,
          meta: backupPayload.meta
        }, { status: 500 });
      }
    }

    // Direct JSON file download response
    const jsonString = JSON.stringify(backupPayload, null, 2);
    return new NextResponse(jsonString, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });

  } catch (error: any) {
    console.error('Error generating system backup:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
