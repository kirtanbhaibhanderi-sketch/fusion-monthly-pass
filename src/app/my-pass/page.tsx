'use client';

import { useState, Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

function MyPassLoginContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(searchParams.get('error') || '');

  useEffect(() => {
    if (searchParams.get('error')) {
      setError(searchParams.get('error') || '');
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();
      if (res.ok) {
        setMessage('A secure login link has been sent to your email address. Please check your inbox.');
      } else {
        setError(data.error || 'Failed to send login link');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="card animate-fade-in" style={{ maxWidth: '400px', width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
        <h1 style={{ fontSize: '1.8rem', textAlign: 'center', marginBottom: '0.5rem', color: '#fbbf24' }}>Customer Login</h1>
        <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '2rem', fontSize: '0.9rem' }}>Enter your email address to securely access your cinema passes.</p>
        
        {error && <div style={{ color: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</div>}
        {message && <div style={{ color: '#22c55e', backgroundColor: 'rgba(34,197,94,0.1)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email" style={{ color: '#e5e7eb' }}>Email Address</label>
            <input 
              type="email" 
              id="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              placeholder="Enter your email" 
              required 
              style={{ color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.2)' }}
            />
          </div>
          
          <button type="submit" className="btn btn-gold" disabled={loading} style={{ width: '100%', marginTop: '1rem' }}>
            {loading ? 'Sending Link...' : 'Send Magic Link'}
          </button>
        </form>
        
        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <a href="/" style={{ color: '#9ca3af', textDecoration: 'underline', fontSize: '0.9rem' }}>Return to Homepage</a>
        </div>
      </div>
    </div>
  );
}

export default function MyPassLogin() {
  return (
    <Suspense fallback={<div style={{ color: 'white', textAlign: 'center', padding: '2rem' }}>Loading...</div>}>
      <MyPassLoginContent />
    </Suspense>
  );
}
