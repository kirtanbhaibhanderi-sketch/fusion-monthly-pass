import { prisma } from '@/lib/prisma';
import PassViewer from './PassViewer';
import { notFound } from 'next/navigation';

export default async function PublicPassPage({
  params
}: {
  params: { id: string }
}) {
  const { id } = await params;
  
  const pass = await prisma.pass.findUnique({
    where: { id },
    include: { cinema: true }
  });

  if (!pass) {
    return notFound();
  }

  return <PassViewer pass={pass} />;
}
