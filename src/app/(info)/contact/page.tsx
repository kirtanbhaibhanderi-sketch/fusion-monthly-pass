import { prisma } from '@/lib/prisma';

export const revalidate = 0;

export default async function ContactPage() {
  let sysSettings = null;
  let defaultCinema = null;
  try {
    sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
    defaultCinema = await prisma.cinema.findFirst();
  } catch (err) {
    console.warn("Skipping DB fetch during build for contact page", err);
  }
  
  const message = sysSettings?.supportMessage || "We're here to help. If you have any questions, please reach out to us.";
  
  const email1 = defaultCinema?.supportEmail || sysSettings?.supportEmail || 'support@fusioncinemas.com';
  const email2 = defaultCinema?.supportEmail2 || sysSettings?.supportEmail2 || '';
  
  const phone1 = sysSettings?.supportPhone || defaultCinema?.whatsappNumber || '+91 0000000000';
  const phone2 = defaultCinema?.supportPhone2 || sysSettings?.supportPhone2 || '';
  
  const address = defaultCinema?.address || sysSettings?.supportAddress || 'Fusion Cinemas, HQ';

  return (
    <div className="container contact-style-1">
      <h1 className="title">Contact Us</h1>
      <div className="glass-panel contact-style-2" style={{ padding: '2.5rem' }}>
        <p className="contact-style-3" style={{ fontSize: '1.1rem', color: '#cbd5e1', marginBottom: '2rem' }}>{message}</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Email Section */}
          <div className="contact-style-4" style={{ fontSize: '1.05rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <strong style={{ color: '#fbbf24' }}>📧 Primary Email:</strong> <span>{email1}</span>
            </div>
            {email2 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                <strong style={{ color: '#fbbf24' }}>📧 Secondary Email:</strong> <span>{email2}</span>
              </div>
            )}
          </div>

          {/* Phone Section */}
          <div className="contact-style-5" style={{ fontSize: '1.05rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <strong style={{ color: '#fbbf24' }}>📞 Phone (1):</strong> <span>{phone1}</span>
            </div>
            {phone2 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                <strong style={{ color: '#fbbf24' }}>📞 Phone (2):</strong> <span>{phone2}</span>
              </div>
            )}
          </div>

          {/* Address Section */}
          <div className="contact-style-6" style={{ fontSize: '1.05rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <strong style={{ color: '#fbbf24' }}>📍 Address:</strong> <span>{address}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
