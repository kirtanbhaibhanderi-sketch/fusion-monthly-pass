'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ScanAction({ passId, usesLeft, availableMovies = [] }: { passId: string, usesLeft: number, availableMovies?: string[] }) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  // Default to the first available movie if there are any
  const [movieName, setMovieName] = useState(availableMovies.length > 0 ? availableMovies[0] : '');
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
        setTimeout(() => {
          router.push('/cashier');
        }, 1500); // 1.5 second delay before redirecting to scan the next card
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
      <div className="mb-1rem text-success font-bold" style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px' }}>
        Successfully Marked as Used! Redirecting to scanner...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1rem">
      {error && <div className="text-danger font-bold">{error}</div>}
      
      <div className="text-left">
        <label className="mb-0-5rem text-muted" style={{ display: 'block' }}>Movie Name</label>
        {availableMovies.length > 0 ? (
          <select 
            value={movieName}
            onChange={(e) => setMovieName(e.target.value)}
            className="portal-input w-full"
            style={{ appearance: 'none', background: 'rgba(0,0,0,0.3) url("data:image/svg+xml;utf8,<svg fill=\'%23fbbf24\' height=\'24\' viewBox=\'0 0 24 24\' width=\'24\' xmlns=\'http://www.w3.org/2000/svg\'><path d=\'M7 10l5 5 5-5z\'/><path d=\'M0 0h24v24H0z\' fill=\'none\'/></svg>") no-repeat right 10px center' }}
          >
            {availableMovies.map((movie) => (
              <option key={movie} value={movie} style={{ background: '#0f172a', color: 'white' }}>{movie}</option>
            ))}
          </select>
        ) : (
          <input 
            type="text" 
            value={movieName}
            onChange={(e) => setMovieName(e.target.value)}
            placeholder="e.g. Avengers: Endgame"
            className="portal-input w-full"
          />
        )}
      </div>
      
      <div className="text-left">
        <label className="mb-0-5rem text-muted" style={{ display: 'block' }}>Show Time</label>
        <input 
          type="time" 
          value={showTime}
          onChange={(e) => setShowTime(e.target.value)}
          className="portal-input w-full"
        />
      </div>

      <button 
        className="portal-btn portal-btn-success w-full mt-1rem" 
        style={{ fontSize: '1.25rem', padding: '1rem' }} 
        onClick={handleMarkUsed}
        disabled={loading}
      >
        {loading ? 'Processing...' : 'Deduct 1 Use'}
      </button>
    </div>
  );
}
