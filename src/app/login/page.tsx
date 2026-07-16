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
    themeColor: '#fbbf24',
    themeStyle: 'DARK',
    customLogoUrl: '',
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
              themeColor: data.cinema.themeColor || '#fbbf24',
              themeStyle: data.cinema.themeStyle || 'DARK',
              customLogoUrl: data.cinema.customLogoUrl || '',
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

  // Define theme-specific styles
  const isLight = settings.themeStyle === 'LIGHT';
  const themeStyles = {
    '--primary-color': settings.themeColor,
    '--bg-color': isLight ? '#f3f4f6' : '#0a0a0a',
    '--text-color': isLight ? '#111827' : '#ffffff',
    '--card-bg': isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.05)',
  } as React.CSSProperties;

  if (settingsLoading) {
    return <div style={{ color: 'white' }}>Loading Login Portal...</div>;
  }

  const displayLogoUrl = settings.customLogoUrl || null;

  return (
    <div className="container flex-center flex-col" style={{ ...themeStyles, backgroundColor: 'var(--bg-color)', minHeight: '100vh' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .ux-input { transition: all 0.2s; padding: 1rem; border-radius: 12px; outline: none; width: 100%; }
        .ux-input:focus { border-color: ${settings.themeColor} !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; }
      `}} />
      <div className="glass-panel animate-fade-in" style={{ maxWidth: '400px', width: '100%', textAlign: 'center', background: 'var(--card-bg)' }}>
        
        {displayLogoUrl && (
          <div className="flex-center mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={displayLogoUrl} alt={settings.cinemaName} style={{ height: '50px', objectFit: 'contain', borderRadius: '8px' }} />
          </div>
        )}
        <h2 className="title" style={{ color: 'var(--text-color)' }}>
          {settings.cinemaName ? `${settings.cinemaName} Staff` : 'Staff Login'}
        </h2>
        
        <p className="subtitle">Enter your credentials to continue</p>
      
      {error && <div className="text-center mb-2" style={{ color: 'var(--danger)' }}>{error}</div>}

      <form onSubmit={handleLogin}>
        <div className="input-group mb-2 text-left">
          <label htmlFor="username" className="mb-1" style={{ color: 'var(--text-color)', display: 'block' }}>Username</label>
          <input 
            className="ux-input"
            type="text" 
            id="username"
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            placeholder="admin or cashier" 
            style={{ color: 'var(--text-color)', background: isLight ? '#ffffff' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(128,128,128,0.3)' }}
            autoFocus
          />
        </div>
        <div className="input-group mb-3 text-left">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
            <label htmlFor="password" style={{ color: 'var(--text-color)' }}>Password</label>
            <a href="/forgot-password" style={{ fontSize: '0.8rem', color: settings.themeColor, textDecoration: 'none' }}>Forgot Password?</a>
          </div>
          <input 
            className="ux-input"
            type="password" 
            id="password"
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="••••••••" 
            style={{ color: 'var(--text-color)', background: isLight ? '#ffffff' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(128,128,128,0.3)' }}
          />
        </div>
        <button type="submit" className="btn w-full mt-2" style={{ background: settings.themeColor, color: '#000' }} disabled={loading}>
          {loading ? 'Authenticating...' : 'Sign In'}
        </button>
      </form>
    </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'white', marginTop: '20vh' }}>Loading Login Portal...</div>}>
      <LoginForm />
    </Suspense>
  );
}
