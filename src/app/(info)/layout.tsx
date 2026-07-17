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
    <div className="layout-style-1">
      {/* Navigation Bar */}
      <nav className="layout-style-2">
        <div className="container layout-style-3">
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
          
          <div className="info-nav-container layout-style-4">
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
      <main className="layout-style-5">
        {children}
      </main>
    </div>
  );
}
