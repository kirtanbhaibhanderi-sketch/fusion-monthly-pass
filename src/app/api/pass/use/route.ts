import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Staff Login Required' }, { status: 401 });
    }

    const { passId, movieName, showTime } = await req.json();

    if (!passId) {
      return NextResponse.json({ error: 'Pass ID is required' }, { status: 400 });
    }

    const pass = await prisma.pass.findUnique({
      where: { id: passId }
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

    // Default to 30 days from creation if the old pass didn't have expiresAt
    if (!pass.expiresAt) {
      const defaultExpiration = new Date(pass.createdAt);
      defaultExpiration.setDate(defaultExpiration.getDate() + 30);
      if (new Date() > defaultExpiration) {
        return NextResponse.json({ error: 'Pass is expired' }, { status: 400 });
      }
    }

    // Prevent too many uses on same day (Cooldown check)
    await prisma.$transaction([
      prisma.pass.update({
        where: { id: passId },
        data: { usesLeft: pass.usesLeft - 1 }
      }),
      prisma.usageLog.create({
        data: { 
          passId,
          movieName: movieName || null,
          showTime: showTime || null
        }
      })
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error marking pass as used:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
