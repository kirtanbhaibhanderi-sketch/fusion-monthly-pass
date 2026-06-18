import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cinemas = await prisma.cinema.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json({ success: true, cinemas });
  } catch (error) {
    console.error('Error fetching cinemas:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name } = await req.json();

    if (!name) {
      return NextResponse.json({ error: 'Cinema name is required' }, { status: 400 });
    }

    const cinema = await prisma.cinema.create({
      data: { name },
    });

    return NextResponse.json({ success: true, cinema });
  } catch (error) {
    console.error('Error creating cinema:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
