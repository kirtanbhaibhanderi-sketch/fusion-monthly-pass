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

  const displayLogoUrl = settings.customLogoUrl || (settings.cinemaName ? `https://ui-avatars.com/api/?name=${encodeURIComponent(settings.cinemaName)}&background=${settings.themeColor.replace('#', '')}&color=fff&bold=true&size=128` : null);

  return (
    <div className="container" style={{ ...themeStyles, backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="glass-panel animate-fade-in" style={{ maxWidth: '400px', width: '100%', textAlign: 'center', background: 'var(--card-bg)' }}>
        
        {displayLogoUrl ? (
          <div style={{ background: '#ffffff', padding: '0.75rem 1.5rem', borderRadius: '100px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginBottom: '1.5rem' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={displayLogoUrl} alt={settings.cinemaName} style={{ height: '40px', borderRadius: settings.customLogoUrl ? '0' : '20px', objectFit: 'contain' }} />
            {!settings.customLogoUrl && <span style={{ marginLeft: '0.75rem', fontWeight: '800', fontSize: '1.1rem', color: '#111827', letterSpacing: '-0.5px' }}>{settings.cinemaName}</span>}
          </div>
        ) : (
          <h2 className="title" style={{ color: 'var(--text-color)' }}>{settings.cinemaName ? `${settings.cinemaName} Staff` : 'Staff Login'}</h2>
        )}
        
        <p className="subtitle">Enter your credentials to continue</p>
      
      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}

      <form onSubmit={handleLogin}>
        <div className="input-group" style={{ textAlign: 'left' }}>
          <label htmlFor="username" style={{ color: 'var(--text-color)' }}>Username</label>
          <input 
            type="text" 
            id="username"
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            placeholder="admin or cashier" 
            style={{ color: 'white' }}
            autoFocus
          />
        </div>
        <div className="input-group" style={{ textAlign: 'left' }}>
          <label htmlFor="password" style={{ color: 'var(--text-color)' }}>Password</label>
          <input 
            type="password" 
            id="password"
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="••••••••" 
            style={{ color: 'white' }}
          />
        </div>
        <button type="submit" className="btn" style={{ width: '100%', marginTop: '1rem', background: settings.themeColor, color: '#000' }} disabled={loading}>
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
