import { prisma } from '@/lib/prisma';

export const revalidate = 0;

export default async function ContactPage() {
  let sysSettings = null;
  try {
    sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
  } catch (err) {
    console.warn("Skipping DB fetch during build for contact page", err);
  }
  
  const message = sysSettings?.supportMessage || "We're here to help. If you have any questions, please reach out to us.";
  const email = sysSettings?.supportEmail || 'support@fusioncinemas.com';
  const phone = sysSettings?.supportPhone || '+91 0000000000';
  const address = sysSettings?.supportAddress || 'Fusion Cinemas, HQ';

  return (
    <div className="container contact-style-1">
      <h1 className="title">Contact Us</h1>
      <div className="glass-panel contact-style-2">
        <p className="contact-style-3">{message}</p>
        
        <div className="contact-style-4">
          <strong>Email:</strong> {email}
        </div>
        <div className="contact-style-5">
          <strong>Phone:</strong> {phone}
        </div>
        <div className="contact-style-6">
          <strong>Address:</strong> {address}
        </div>
      </div>
    </div>
  );
}
