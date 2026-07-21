'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RenewalPortal() {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1>(0);
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier) return;

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, cinemaName: 'Fusion Cinemas' })
      });

      const data = await res.json();
      if (res.ok) {
        setStep(1);
        setMessage('A 6-digit security code has been sent to your registered email address.');
      } else {
        setError(data.error || 'Failed to send security code.');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    }
    setLoading(false);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit code.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, otp })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (!data.pass) {
          setError('No digital pass found in the database.');
          setLoading(false);
          return;
        }

        // Smart Redirect Logic
        if (data.pass.needsRenewal) {
          window.location.href = `/p/${data.pass.id}/renew`;
        } else {
          // If they still have an active pass, redirect them to the pass view
          window.location.href = `/p/${data.pass.id}`;
        }
      } else {
        setError(data.error || 'Invalid code. Please try again.');
        setLoading(false);
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="my-pass-style-1">
      <div className="card animate-fade-in my-pass-style-2" style={{ maxWidth: '500px' }}>
        
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/fusion-logo-transparent.png" alt="Cinema Logo" style={{ height: '80px', marginBottom: '1rem', objectFit: 'contain' }} />
          <h1 className="my-pass-style-3" style={{ textAlign: 'center', marginBottom: '0.2rem' }}>
            Fusion Cinemas
          </h1>
          <h2 style={{ color: '#fbbf24', fontSize: '1.2rem', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>
            Digital Card Portal
          </h2>
          <p className="my-pass-style-4" style={{ textAlign: 'center' }}>Securely look up, download, or renew your cinema pass.</p>
        </div>

        {error && <div className="my-pass-style-5">{error}</div>}
        {message && <div className="my-pass-style-6">{message}</div>}

        {step === 0 ? (
          <form onSubmit={handleSendOtp}>
            <div className="input-group">
              <label className="my-pass-style-7">Email Address or Phone Number</label>
              <input 
                type="text" 
                value={identifier} 
                onChange={(e) => setIdentifier(e.target.value)} 
                placeholder="Enter your registered details" 
                required 
                className="my-pass-style-12"
              />
            </div>
            
            <button type="submit" className="btn btn-gold my-pass-style-8" disabled={loading}>
              {loading ? 'Searching Database...' : 'Find My Pass'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <div className="input-group">
              <label className="my-pass-style-7">6-Digit Security Code</label>
              <input 
                type="text" 
                value={otp} 
                onChange={(e) => setOtp(e.target.value)} 
                placeholder="Enter code from email" 
                required 
                maxLength={6}
                className="my-pass-style-12"
                style={{ letterSpacing: '8px', textAlign: 'center', fontSize: '1.25rem', fontWeight: 'bold' }}
              />
            </div>
            
            <button type="submit" className="btn btn-gold my-pass-style-8" disabled={loading}>
              {loading ? 'Verifying...' : 'Access Digital Card'}
            </button>
            
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button 
                type="button" 
                onClick={() => { setStep(0); setOtp(''); setMessage(''); setError(''); }}
                style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '0.95rem', textDecoration: 'underline' }}
              >
                Use a different email or phone
              </button>
            </div>
          </form>
        )}
        
        <div className="my-pass-style-9" style={{ marginTop: '2rem' }}>
          <Link href="/" className="my-pass-style-10">Return to Homepage</Link>
        </div>
      </div>
    </div>
  );
}
