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

    const trimmedName = movieName.trim();
    const trimmedMessage = message.trim();

    // Case-insensitive check to prevent duplicate entries like "Avatar" vs "avatar"
    const existing = await prisma.movieGreeting.findFirst({
      where: {
        movieName: {
          equals: trimmedName,
          mode: 'insensitive'
        }
      }
    });

    let movie;
    if (existing) {
      movie = await prisma.movieGreeting.update({
        where: { id: existing.id },
        data: { 
          movieName: trimmedName,
          message: trimmedMessage 
        }
      });
    } else {
      movie = await prisma.movieGreeting.create({
        data: { 
          movieName: trimmedName, 
          message: trimmedMessage 
        }
      });
    }

    return NextResponse.json({ movie });
  } catch (error: any) {
    console.error('Error saving movie:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { id, movieName } = body;
    const target = id || movieName;

    if (!target) {
      return NextResponse.json({ error: 'Movie ID or name is required' }, { status: 400 });
    }

    await prisma.movieGreeting.deleteMany({
      where: {
        OR: [
          { id: target },
          { movieName: target }
        ]
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting movie:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
