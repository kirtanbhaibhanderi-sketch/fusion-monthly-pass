'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const AmbientLights = () => (
  <>
    <div className="renew-style-31" />
    <div className="renew-style-32" />
  </>
);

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
          router.push(`/p/${data.pass.id}/renew`);
        } else {
          // If they still have an active pass, redirect them to the pass view
          router.push(`/p/${data.pass.id}`);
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
    <main className="renew-bg" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <AmbientLights />
      
      <div className="renew-glass-card" style={{ maxWidth: '450px', width: '90%', padding: '2.5rem' }}>
        
        <div className="renew-style-13" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/fusion-logo-transparent.png" alt="Cinema Logo" style={{ height: '70px', marginBottom: '1rem', objectFit: 'contain' }} />
          <h1 className="renew-style-16" style={{ fontSize: '1.8rem', marginBottom: '0.2rem' }}>
            Card Renewal Portal
          </h1>
          <p className="renew-style-17">Securely look up and reactivate your pass.</p>
        </div>

        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', fontSize: '0.9rem', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            {error}
          </div>
        )}
        
        {message && (
          <div style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', fontSize: '0.9rem', textAlign: 'center', border: '1px solid rgba(34, 197, 94, 0.2)' }}>
            {message}
          </div>
        )}

        {step === 0 ? (
          <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: '#9ca3af', fontSize: '0.9rem', fontWeight: '500' }}>Email Address or Phone Number</label>
              <input 
                type="text" 
                value={identifier} 
                onChange={(e) => setIdentifier(e.target.value)} 
                placeholder="Enter your registered details" 
                required 
                style={{ width: '100%', padding: '1rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', color: '#fff', fontSize: '1rem', outline: 'none' }}
                onFocus={(e) => e.target.style.borderColor = 'rgba(251, 191, 36, 0.5)'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
              />
            </div>
            
            <button 
              type="submit" 
              disabled={loading}
              style={{ width: '100%', padding: '1.25rem', background: loading ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: loading ? '#9ca3af' : '#000000', borderRadius: '12px', fontWeight: '800', fontSize: '1.1rem', cursor: loading ? 'not-allowed' : 'pointer', border: 'none', transition: 'all 0.2s ease', display: 'flex', justifyContent: 'center' }}
            >
              {loading ? 'Searching...' : 'Find My Pass'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: '#9ca3af', fontSize: '0.9rem', fontWeight: '500' }}>6-Digit Security Code</label>
              <input 
                type="text" 
                value={otp} 
                onChange={(e) => setOtp(e.target.value)} 
                placeholder="Enter code from email" 
                required 
                maxLength={6}
                style={{ width: '100%', padding: '1rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', color: '#fff', fontSize: '1.2rem', outline: 'none', letterSpacing: '4px', textAlign: 'center', fontWeight: '600' }}
                onFocus={(e) => e.target.style.borderColor = 'rgba(251, 191, 36, 0.5)'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
              />
            </div>
            
            <button 
              type="submit" 
              disabled={loading}
              style={{ width: '100%', padding: '1.25rem', background: loading ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: loading ? '#9ca3af' : '#000000', borderRadius: '12px', fontWeight: '800', fontSize: '1.1rem', cursor: loading ? 'not-allowed' : 'pointer', border: 'none', transition: 'all 0.2s ease', display: 'flex', justifyContent: 'center' }}
            >
              {loading ? 'Verifying...' : 'Access Digital Card'}
            </button>
            <button 
              type="button" 
              onClick={() => { setStep(0); setOtp(''); setMessage(''); setError(''); }}
              style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '0.9rem', textDecoration: 'underline' }}
            >
              Use a different email or phone
            </button>
          </form>
        )}
        
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <Link href="/" style={{ color: '#6b7280', fontSize: '0.9rem', textDecoration: 'none' }}>
            ← Return to Homepage
          </Link>
        </div>
      </div>
    </main>
  );
}
