import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const pass = await prisma.pass.findUnique({
      where: { id },
      select: {
        id: true,
        usesLeft: true,
        totalLimit: true,
        expiresAt: true,
        isPaid: true,
        createdAt: true,
        usageLogs: {
          orderBy: { usedAt: 'desc' },
          take: 5,
        }
      }
    });

    if (!pass) {
      return NextResponse.json({ error: 'Pass not found' }, { status: 404 });
    }

    return NextResponse.json({ pass });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
