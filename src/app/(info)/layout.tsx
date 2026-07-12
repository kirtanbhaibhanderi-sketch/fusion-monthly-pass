'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function InfoLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const links = [
    { name: 'Terms & Conditions', path: '/terms' },
    { name: 'Privacy Policy', path: '/privacy' },
    { name: 'Cancellation & Refund', path: '/refund' },
    { name: 'Shipping & Delivery', path: '/shipping' },
    { name: 'Contact Us', path: '/contact' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0a0a0c' }}>
      {/* Navigation Bar */}
      <nav style={{ 
        background: 'rgba(10, 10, 12, 0.9)', 
        backdropFilter: 'blur(12px)', 
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        padding: '1rem',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <div className="container" style={{ 
          display: 'flex', 
          gap: '0.5rem', 
          overflowX: 'auto', 
          whiteSpace: 'nowrap',
          maxWidth: '800px',
          margin: '0 auto',
          scrollbarWidth: 'none', // Firefox
          msOverflowStyle: 'none', // IE
          WebkitOverflowScrolling: 'touch' // iOS
        }}>
          <style dangerouslySetInnerHTML={{__html: `
            .info-nav-container::-webkit-scrollbar {
              display: none;
            }
            .info-nav-link {
              padding: 0.6rem 1.2rem;
              border-radius: 100px;
              color: #9ca3af;
              text-decoration: none;
              font-size: 0.85rem;
              font-weight: 600;
              transition: all 0.2s ease;
              border: 1px solid transparent;
            }
            .info-nav-link:hover {
              color: white;
              background: rgba(255,255,255,0.05);
            }
            .info-nav-link.active {
              color: #fbbf24;
              background: rgba(251, 191, 36, 0.1);
              border: 1px solid rgba(251, 191, 36, 0.3);
            }
          `}} />
          
          <div className="info-nav-container" style={{ display: 'flex', gap: '0.5rem', width: '100%', overflowX: 'auto' }}>
            {links.map(link => {
              const isActive = pathname === link.path;
              return (
                <Link 
                  key={link.path} 
                  href={link.path}
                  className={`info-nav-link ${isActive ? 'active' : ''}`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Page Content */}
      <main style={{ flex: 1 }}>
        {children}
      </main>
    </div>
  );
}
