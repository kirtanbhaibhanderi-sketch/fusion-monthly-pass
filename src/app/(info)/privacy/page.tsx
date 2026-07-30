import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function PrivacyPage() {
  const pageData = await prisma.contentPage.findUnique({
    where: { slug: 'privacy' }
  });

  if (!pageData) return notFound();

  return (
    <div className="container privacy-style-1">
      <h1 className="title">{pageData.title}</h1>
      <div 
        className="glass-panel privacy-style-2"
        dangerouslySetInnerHTML={{ __html: pageData.content }}
      />
    </div>
  );
}
