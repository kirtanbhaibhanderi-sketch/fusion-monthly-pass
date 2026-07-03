'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("CASHIER PAGE CRASHED:", error);
  }, [error]);

  return (
    <div style={{ padding: '2rem', background: '#1e1b4b', minHeight: '100vh', color: 'white' }}>
      <h2 style={{ color: '#ef4444', marginBottom: '1rem' }}>Something went wrong in the Cashier Portal!</h2>
      <div style={{ background: 'rgba(0,0,0,0.5)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', fontFamily: 'monospace' }}>
        <strong>Error Message:</strong> {error.message}
      </div>
      <div style={{ background: 'rgba(0,0,0,0.5)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', fontFamily: 'monospace', whiteSpace: 'pre-wrap', fontSize: '0.8rem' }}>
        <strong>Stack Trace:</strong><br />
        {error.stack}
      </div>
      <button
        onClick={() => reset()}
        style={{ padding: '0.5rem 1rem', background: '#fbbf24', color: 'black', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}
      >
        Try again
      </button>
    </div>
  );
}
