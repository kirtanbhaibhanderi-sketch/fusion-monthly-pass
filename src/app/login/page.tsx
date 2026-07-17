'use client';

import { useState, Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');
  const cinemaId = searchParams.get('cinemaId');
  
  const [settings, setSettings] = useState({
    cinemaName: ''
  });

  const [settingsLoading, setSettingsLoading] = useState(!!cinemaId);
  useEffect(() => {
    if (cinemaId) {
      fetch(`/api/cinema/${cinemaId}/settings`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.cinema) {
            setSettings({
              cinemaName: data.cinema.name
            });
          }
        })
        .catch(console.error)
        .finally(() => setSettingsLoading(false));
    }
  }, [cinemaId]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Username and password are required');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await res.json();

      if (res.ok) {
        // Redirect based on query parameter or role
        if (redirectUrl) {
          window.location.href = redirectUrl;
        } else if (data.role === 'ADMIN') {
          window.location.href = '/admin';
        } else {
          // Both CASHIER and OWNER go to the cashier portal (Owner portal has extra settings)
          window.location.href = '/cashier';
        }
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      console.error(err);
      setError('Connection error');
    }
    setLoading(false);
  };

  if (settingsLoading) {
    return <div className="login-style-1">Loading Login Portal...</div>;
  }

  return (
    <div className="container flex-center flex-col login-style-2">
      <style dangerouslySetInnerHTML={{__html: `
        .ux-input { transition: all 0.2s; padding: 1rem; border-radius: 12px; outline: none; width: 100%; }
        .ux-input:focus { border-color: var(--primary) !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; }
      `}} />
      <div className="glass-panel animate-fade-in login-style-3">
        
        <h2 className="title login-style-4">
          {settings.cinemaName ? `${settings.cinemaName} Staff` : 'Staff Login'}
        </h2>
        
        <p className="subtitle">Enter your credentials to continue</p>
      
      {error && <div className="text-center mb-2 login-style-5">{error}</div>}

      <form onSubmit={handleLogin}>
        <div className="input-group mb-2 text-left">
          <label htmlFor="username" className="mb-1 login-style-6">Username</label>
          <input 
            className="ux-input login-style-12"
            type="text" 
            id="username"
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            placeholder="admin or cashier"
            autoFocus
          />
        </div>
        <div className="input-group mb-3 text-left">
          <div className="login-style-7">
            <label htmlFor="password" className="login-style-8">Password</label>
            <a href="/forgot-password" className="login-style-9">Forgot Password?</a>
          </div>
          <input 
            className="ux-input login-style-13"
            type="password" 
            id="password"
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="••••••••"
          />
        </div>
        <button type="submit" className="btn w-full mt-2 login-style-10" disabled={loading}>
          {loading ? 'Authenticating...' : 'Sign In'}
        </button>
      </form>
    </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="glass-panel login-style-11">Loading Login Portal...</div>}>
      <LoginForm />
    </Suspense>
  );
}
