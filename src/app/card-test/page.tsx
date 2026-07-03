import PassViewer from '../p/[id]/PassViewer';

// Ensure this page is only accessible in development mode for security
export default function CardTestPage() {
  if (process.env.NODE_ENV !== 'development') {
    return <div>Not available in production</div>;
  }

  // Create mock data to render the PassViewer instantly without a database
  const mockPass = {
    id: 'mock-pass-1234',
    name: 'Kirtan Test',
    qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=mock-scan-url',
    totalLimit: 4,
    usesLeft: 2,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
    usageLogs: [
      { id: '1', movieName: 'Inception', showTime: '19:30', usedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
      { id: '2', movieName: 'Interstellar', showTime: '21:00', usedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() }
    ],
    cinema: {
      name: 'Fusion Cinemas',
      themeColor: '#fbbf24',
      themeStyle: 'DARK',
      customLogoUrl: null,
      price: 449,
      currency: 'INR'
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Dev Tool Overlay to easily toggle pass states */}
      <div style={{ position: 'fixed', top: 10, left: 10, zIndex: 9999, background: 'rgba(0,0,0,0.8)', padding: '1rem', borderRadius: '8px', color: 'white', fontFamily: 'monospace' }}>
        <h3 style={{ margin: '0 0 10px 0' }}>Card Sandbox</h3>
        <p style={{ fontSize: '12px', margin: 0, color: '#9ca3af' }}>Edit `src/app/card-test/page.tsx` to tweak mock data instantly.</p>
        <p style={{ fontSize: '12px', margin: '5px 0 0 0', color: '#10b981' }}>Auto-reloads on save.</p>
      </div>
      
      <PassViewer pass={mockPass} />
    </div>
  );
}
