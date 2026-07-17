'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

function MyPassLoginContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(searchParams.get('error') || '');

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
    <div className="my-pass-style-1">
      <div className="card animate-fade-in my-pass-style-2">
        <h1 className="my-pass-style-3">Customer Login</h1>
        <p className="my-pass-style-4">Enter your email address to securely access your cinema passes.</p>
        
        {error && <div className="my-pass-style-5">{error}</div>}
        {message && <div className="my-pass-style-6">{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email" className="my-pass-style-7">Email Address</label>
            <input 
              type="email" 
              id="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              placeholder="Enter your email" 
              required className="my-pass-style-12"
            />
          </div>
          
          <button type="submit" className="btn btn-gold my-pass-style-8" disabled={loading}>
            {loading ? 'Sending Link...' : 'Send Magic Link'}
          </button>
        </form>
        
        <div className="my-pass-style-9">
          <Link href="/" className="my-pass-style-10">Return to Homepage</Link>
        </div>
      </div>
    </div>
  );
}

export default function MyPassLogin() {
  return (
    <Suspense fallback={<div className="my-pass-style-11">Loading...</div>}>
      <MyPassLoginContent />
    </Suspense>
  );
}
