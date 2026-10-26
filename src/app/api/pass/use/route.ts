import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { sendPassUsageEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Staff Login Required' }, { status: 401 });
    }

    const { passId, movieName, showTime, seatNumber } = await req.json();

    if (!passId) {
      return NextResponse.json({ error: 'Pass ID is required' }, { status: 400 });
    }

    const pass = await prisma.pass.findUnique({
      where: { id: passId },
      include: { cinema: true }
    });

    if (!pass) {
      return NextResponse.json({ error: 'Pass not found' }, { status: 404 });
    }

    if (pass.usesLeft <= 0) {
      return NextResponse.json({ error: 'Pass limit reached' }, { status: 400 });
    }

    // EXPIRED CHECK
    // If the pass has an expiresAt date, ensure it is still in the future
    if (pass.expiresAt && new Date() > pass.expiresAt) {
      return NextResponse.json({ error: 'Pass is expired' }, { status: 400 });
    }

    // Default to configured validity (default 30 days) from creation if the old pass didn't have expiresAt
    if (!pass.expiresAt) {
      const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
      const validityDays = sysSettings?.passValidityDays ?? 30;
      const defaultExpiration = new Date(pass.createdAt);
      defaultExpiration.setDate(defaultExpiration.getDate() + validityDays);
      if (new Date() > defaultExpiration) {
        return NextResponse.json({ error: 'Pass is expired' }, { status: 400 });
      }
    }

    // Feature: Strict Calendar Day Usage Limit
    // Compare dates in Indian Standard Time (IST) to allow a user who watched a late night movie to watch a morning movie the next day.
    const mostRecentUsage = await prisma.usageLog.findFirst({
      where: { passId },
      orderBy: { usedAt: 'desc' }
    });

    if (mostRecentUsage) {
      const lastUsedDateIST = new Date(mostRecentUsage.usedAt).toLocaleDateString("en-IN", { timeZone: 'Asia/Kolkata' });
      const todayIST = new Date().toLocaleDateString("en-IN", { timeZone: 'Asia/Kolkata' });
      
      if (lastUsedDateIST === todayIST) {
        return NextResponse.json(
          { error: 'This pass has already been used today (1 ticket per day limit). Please try again tomorrow.' }, 
          { status: 400 }
        );
      }
    }
    const [updatedPass] = await prisma.$transaction([
      prisma.pass.update({
        where: { 
          id: passId,
          usesLeft: { gt: 0 }
        },
        data: { usesLeft: { decrement: 1 } }
      }),
      prisma.usageLog.create({
        data: { 
          passId,
          movieName: movieName || null,
          showTime: showTime || null,
          seatNumber: seatNumber || null
        }
      })
    ]);

    // Send the usage email in the background
    const cinemaName = pass.cinema?.name || 'Fusion Cinemas';
    const remainingUses = updatedPass.usesLeft;
    
    // 1. ALWAYS send the regular Usage Email (Greeting)
    try {
      await sendPassUsageEmail(pass.email, pass.name, cinemaName, movieName || '', showTime, seatNumber);
    } catch (err) {
      console.error('Failed to send pass usage email:', err);
    }

    // 2. If it's the last use, ALSO send the Renewal Prompt Email
    if (remainingUses === 0) {
      try {
        const requestUrl = new URL(req.url);
        const baseUrl = process.env.BASE_URL || requestUrl.origin;
        const publicUrl = `${baseUrl}/p/${pass.id}`;
        
        const { sendRenewalPromptEmail } = await import('@/lib/email');
        await sendRenewalPromptEmail(pass.email, pass.name, cinemaName, pass.id, publicUrl);
      } catch (err) {
        console.error('Failed to process renewal prompt email:', err);
      }
    }


    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error marking pass as used:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
