import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function ShippingPage() {
  const pageData = await prisma.contentPage.findUnique({
    where: { slug: 'shipping' }
  });

  if (!pageData) return notFound();

  return (
    <div className="container shipping-style-1">
      <h1 className="title">{pageData.title}</h1>
      <div 
        className="glass-panel shipping-style-2"
        dangerouslySetInnerHTML={{ __html: pageData.content }}
      />
    </div>
  );
}
