import React from 'react';
import PassViewer from '../p/[id]/PassViewer';

export default function CardTestPage() {
  // Ensure this page is only accessible in development mode for security
  if (process.env.NODE_ENV === 'production') {
    return <div>This page is not available in production.</div>;
  }

  // Create mock data to render the PassViewer instantly without a database
  const mockPass = {
    id: 'mock-pass-1234',
    name: 'Kirtan Test',
    qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=mock-scan-url',
    email: 'kirtan@example.com',
    dob: '1995-08-15',
    phone: '9876543210',
    usesLeft: 2,
    createdAt: '2026-06-01T00:00:00.000Z',
    expiresAt: '2026-07-01T00:00:00.000Z',
    usageLogs: [
      { id: '1', movieName: 'Inception', showTime: '19:30', usedAt: '2026-06-15T19:30:00.000Z' },
      { id: '2', movieName: 'Interstellar', showTime: '21:00', usedAt: '2026-06-16T21:00:00.000Z' }
    ],
    cinema: {
      name: 'Fusion Cinemas',
      address: '123 Entertainment Ave, Movie City',
      price: 449,
      currency: 'INR'
    }
  };
  return (
    <div className="card-test-style-1">
      {/* Dev Tool Overlay to easily toggle pass states */}
      <div className="card-test-style-2">
        <h3 className="card-test-style-3">Card Sandbox</h3>
        <p className="card-test-style-4">Edit `src/app/card-test/page.tsx` to tweak mock data instantly.</p>
        <p className="card-test-style-5">Auto-reloads on save.</p>
      </div>
      
      <PassViewer pass={mockPass} />
    </div>
  );
}
