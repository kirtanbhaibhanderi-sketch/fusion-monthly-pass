'use client';

import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'REQUEST' | 'VERIFY'>('REQUEST');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your email address');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      
      if (res.ok) {
        setSuccess('OTP sent successfully. Please check your inbox.');
        setStep('VERIFY');
      } else {
        setError(data.error || 'Failed to send OTP');
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleVerifyReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || !newPassword) {
      setError('Please enter both OTP and new password');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp, newPassword }),
      });
      const data = await res.json();
      
      if (res.ok) {
        setSuccess('Password reset successfully!');
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else {
        setError(data.error || 'Failed to reset password');
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  return (
    <div className="forgot-password-style-1">
      <div className="forgot-password-style-2">
        
        <div className="forgot-password-style-3">
          <h1 className="forgot-password-style-4">Forgot Password</h1>
          <p className="forgot-password-style-5">
            {step === 'REQUEST' ? 'Enter your email to receive a secure reset code.' : 'Enter the 6-digit code sent to your email.'}
          </p>
        </div>

        {error && <div className="forgot-password-style-6">{error}</div>}
        {success && <div className="forgot-password-style-7">{success}</div>}

        {step === 'REQUEST' ? (
          <form onSubmit={handleRequestOtp} className="forgot-password-style-8">
            <div>
              <label className="forgot-password-style-9">Email Address</label>
              <input 
                type="email" 
                className="ux-input forgot-password-style-15"
                placeholder="cashier@cinema.com" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
            <button type="submit" disabled={loading} style={{ padding: '1rem', background: '#fbbf24', color: '#000', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer', marginTop: '0.5rem', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Sending...' : 'Send Reset Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyReset} className="forgot-password-style-10">
            <div>
              <label className="forgot-password-style-11">6-Digit OTP</label>
              <input 
                type="text" 
                className="ux-input forgot-password-style-16"
                placeholder="e.g. 123456" 
                value={otp}
                onChange={e => setOtp(e.target.value)}
                maxLength={6}
                disabled={loading}
              />
            </div>
            <div>
              <label className="forgot-password-style-12">New Password</label>
              <input 
                type="password" 
                className="ux-input forgot-password-style-17"
                placeholder="Enter new password" 
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <button type="submit" disabled={loading} style={{ padding: '1rem', background: '#10b981', color: '#000', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer', marginTop: '0.5rem', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Resetting...' : 'Reset Password & Login'}
            </button>
          </form>
        )}

        <div className="forgot-password-style-13">
          <a href="/login" className="forgot-password-style-14">
            Back to Login
          </a>
        </div>
      </div>
    </div>
  );
}
