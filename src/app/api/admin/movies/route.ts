import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const movies = await prisma.movieGreeting.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json({ movies });
  } catch (error) {
    console.error('Error fetching movies:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { movieName, message } = body;

    if (!movieName || !message) {
      return NextResponse.json({ error: 'Movie name and message are required' }, { status: 400 });
    }

    const movie = await prisma.movieGreeting.upsert({
      where: { movieName },
      update: { message },
      create: { movieName, message }
    });

    return NextResponse.json({ movie });
  } catch (error) {
    console.error('Error saving movie:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
