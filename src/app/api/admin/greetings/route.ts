import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const greetings = await prisma.movieGreeting.findMany({
      orderBy: { createdAt: 'desc' }
    });
    
    return NextResponse.json({ greetings });
  } catch (error) {
    console.error('Error fetching greetings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { movieName, message } = await req.json();

    if (!movieName || !message) {
      return NextResponse.json({ error: 'Movie name and message are required' }, { status: 400 });
    }

    // Upsert to handle both create and update
    const greeting = await prisma.movieGreeting.upsert({
      where: { movieName: movieName.trim() },
      update: { message: message.trim() },
      create: { 
        movieName: movieName.trim(), 
        message: message.trim() 
      }
    });

    return NextResponse.json({ greeting });
  } catch (error) {
    console.error('Error saving greeting:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await prisma.movieGreeting.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting greeting:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
