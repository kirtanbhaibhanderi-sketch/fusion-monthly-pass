'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ScanAction({ passId }: { passId: string, usesLeft: number }) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleMarkUsed = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/pass/use', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passId })
      });
      const data = await res.json();
      
      if (res.ok) {
        setSuccess(true);
        router.refresh();
      } else {
        setError(data.error || 'Failed to mark as used');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred');
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '8px', fontWeight: 'bold' }}>
        Successfully Marked as Used!
      </div>
    );
  }

  return (
    <div>
      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      <button 
        className="btn btn-success" 
        style={{ width: '100%', fontSize: '1.25rem', padding: '1rem' }} 
        onClick={handleMarkUsed}
        disabled={loading}
      >
        {loading ? 'Processing...' : 'Mark as Used'}
      </button>
    </div>
  );
}
