import { prisma } from '@/lib/prisma';
import PassViewer from './PassViewer';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';

export default async function PublicPassPage({
  params
}: {
  params: { id: string }
}) {
  const { id } = await params;
  
  const pass = await prisma.pass.findUnique({
    where: { id },
    include: { 
      cinema: true,
      usageLogs: {
        orderBy: { usedAt: 'desc' }
      }
    }
  });

  if (!pass) {
    return notFound();
  }

  // Generate QR code URL using external API to avoid canvas/native bindings issues on Vercel
  const headersList = headers();
  const host = headersList.get('host') || 'monthly-pass-smoky.vercel.app';
  const protocol = host.includes('localhost') ? 'http' : 'https';
  const scanUrl = `${protocol}://${host}/scan?id=${pass.id}`;
  
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(scanUrl)}`;

  // Inject generated QR code into pass object so PassViewer can use it
  const passWithQr = { ...pass, qrCodeUrl };

  return <PassViewer pass={passWithQr} />;
}
