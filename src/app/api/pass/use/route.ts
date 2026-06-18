import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Staff Login Required' }, { status: 401 });
    }

    const { passId } = await req.json();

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
      return NextResponse.json({ error: 'Pass usage limit exhausted' }, { status: 400 });
    }

    // Transaction to update uses and create log
    await prisma.$transaction([
      prisma.pass.update({
        where: { id: passId },
        data: { usesLeft: pass.usesLeft - 1 }
      }),
      prisma.usageLog.create({
        data: { passId }
      })
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error marking pass as used:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
