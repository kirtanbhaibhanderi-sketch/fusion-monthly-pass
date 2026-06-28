'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ScanAction({ passId }: { passId: string, usesLeft: number }) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  const [movieName, setMovieName] = useState('');
  const [showTime, setShowTime] = useState('');
  
  const router = useRouter();

  const handleMarkUsed = async () => {
    if (!movieName || !showTime) {
      setError('Please enter Movie Name and Show Time.');
      return;
    }
  
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/pass/use', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passId, movieName, showTime })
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {error && <div style={{ color: 'var(--danger)', fontWeight: 'bold' }}>{error}</div>}
      
      <div style={{ textAlign: 'left' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', color: '#9ca3af' }}>Movie Name</label>
        <input 
          type="text" 
          value={movieName}
          onChange={(e) => setMovieName(e.target.value)}
          placeholder="e.g. Avengers: Endgame"
          style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
        />
      </div>
      
      <div style={{ textAlign: 'left' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', color: '#9ca3af' }}>Show Time</label>
        <input 
          type="time" 
          value={showTime}
          onChange={(e) => setShowTime(e.target.value)}
          style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
        />
      </div>

      <button 
        className="btn btn-success" 
        style={{ width: '100%', fontSize: '1.25rem', padding: '1rem', marginTop: '1rem' }} 
        onClick={handleMarkUsed}
        disabled={loading}
      >
        {loading ? 'Processing...' : 'Deduct 1 Use'}
      </button>
    </div>
  );
}
