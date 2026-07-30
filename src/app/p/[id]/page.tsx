import { prisma } from '@/lib/prisma';
import PassViewer from './PassViewer';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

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

  const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
  const validityDays = sysSettings?.passValidityDays ?? 30;

  // Generate QR code URL using external API to avoid canvas/native bindings issues on Vercel
  const headersList = await headers();
  const host = headersList.get('host') || 'monthly-pass-smoky.vercel.app';
  const protocol = host.includes('localhost') ? 'http' : 'https';
  const scanUrl = `${protocol}://${host}/scan?id=${pass.id}`;
  
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(scanUrl)}`;

  // Fetch the QR code image on the server and convert it to a base64 data URI
  // This completely eliminates any CORS "canvas tainted" errors when the user clicks 'Save Pass to Phone' (html2canvas)
  let qrCodeDataUri = qrCodeUrl;
  try {
    const qrRes = await fetch(qrCodeUrl, { signal: AbortSignal.timeout(2500) });
    if (qrRes.ok) {
      const arrayBuffer = await qrRes.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      qrCodeDataUri = `data:image/png;base64,${base64}`;
    }
  } catch (err) {
    console.error("Failed to base64 encode QR code (timed out or blocked):", err);
    // Fallback to URL if fetch fails
  }

  // Inject generated QR code into pass object so PassViewer can use it
  const passWithQrAndSettings = {
    ...pass,
    qrCodeUrl: qrCodeDataUri,
    validityDays
  };

  return <PassViewer pass={passWithQrAndSettings} />;
}
