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

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, name } = await req.json();

    if (!id || !name || !name.trim()) {
      return NextResponse.json({ error: 'Cinema ID and name are required' }, { status: 400 });
    }

    if (session.role === 'OWNER' && session.cinemaId !== id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updatedCinema = await prisma.cinema.update({
      where: { id },
      data: { name: name.trim() }
    });

    return NextResponse.json({ success: true, cinema: updatedCinema });
  } catch (error) {
    console.error('Error renaming cinema:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await req.json();

    if (!id) {
      return NextResponse.json({ error: 'Cinema ID is required' }, { status: 400 });
    }

    // Check if there are passes or staff associated with this cinema
    const passesCount = await prisma.pass.count({ where: { cinemaId: id } });
    const staffCount = await prisma.user.count({ where: { cinemaId: id } });

    if (passesCount > 0 || staffCount > 0) {
      return NextResponse.json({ error: `Cannot delete cinema: it has ${staffCount} staff and ${passesCount} passes associated with it. Please remove them first.` }, { status: 400 });
    }

    await prisma.cinema.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting cinema:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
