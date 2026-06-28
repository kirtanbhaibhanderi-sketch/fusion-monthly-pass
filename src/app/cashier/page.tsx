'use client';

import { useState, useEffect } from 'react';
import Scanner from './Scanner';

export default function CashierPage() {
  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    phone: '',
    email: '',
  });

  const [paymentVerified, setPaymentVerified] = useState(false);
  const [passData, setPassData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [showCashierTools, setShowCashierTools] = useState(false);
  const [userRole, setUserRole] = useState('CASHIER');
  const [cinemaId, setCinemaId] = useState('');
  
  // Owner Settings
  const [settings, setSettings] = useState({
    name: 'Fusion Cinemas',
    price: 449,
    currency: 'INR',
    customBannerUrl: '',
    customLogoUrl: '',
    themeColor: '#fbbf24',
    themeStyle: 'DARK',
    whatsappNumber: '',
    upiId: '',
    address: '',
    googleMapsUrl: '',
    supportEmail: ''
  });
  const [settingsSuccess, setSettingsSuccess] = useState('');
  const [settingsError, setSettingsError] = useState('');
  
  // Analytics State
  const [stats, setStats] = useState<any>(null);
  
  // Pending Passes State
  const [pendingPasses, setPendingPasses] = useState<any[]>([]);
  const [approving, setApproving] = useState<string | null>(null);

  // Fetch role and settings on mount
  useEffect(() => {
    fetch(`/api/auth/me?t=${Date.now()}`)
      .then(res => res.json())
      .then(data => {
        if (data.role) {
          setUserRole(data.role);
          setCinemaId(data.cinemaId);
          if (data.role === 'OWNER' && data.cinemaId) {
            // Fetch Settings
            fetch(`/api/cinema/${data.cinemaId}/settings?t=${Date.now()}`)
              .then(r => r.json())
              .then(sData => {
                if (sData.success) {
                  setSettings({
                    name: sData.cinema.name || 'Fusion Cinemas',
                    price: sData.cinema.price || 449,
                    currency: sData.cinema.currency || 'INR',
                    customBannerUrl: sData.cinema.customBannerUrl || '',
                    customLogoUrl: sData.cinema.customLogoUrl || '',
                    themeColor: sData.cinema.themeColor || '#fbbf24',
                    themeStyle: sData.cinema.themeStyle || 'DARK',
                    whatsappNumber: sData.cinema.whatsappNumber || '',
                    upiId: sData.cinema.upiId || '',
                    address: sData.cinema.address || '',
                    googleMapsUrl: sData.cinema.googleMapsUrl || '',
                    supportEmail: sData.cinema.supportEmail || ''
                  });
                }
              });

            // Fetch Analytics
            fetch(`/api/admin/stats?t=${Date.now()}`)
              .then(r => r.json())
              .then(statData => {
                if (statData.success) {
                  setStats(statData);
                }
              });
              
            // Fetch Pending Passes
            fetch(`/api/pass/pending?t=${Date.now()}`)
              .then(r => r.json())
              .then(pendingData => {
                if (pendingData.success) {
                  setPendingPasses(pendingData.passes);
                }
              });
          }
        }
      })
      .catch(console.error);
  }, []);

  const handleApprove = async (passId: string) => {
    setApproving(passId);
    try {
      const res = await fetch('/api/pass/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passId })
      });
      if (res.ok) {
        // Remove from pending list
        setPendingPasses(prev => prev.filter(p => p.id !== passId));
        // Optionally show success or trigger refetch of stats
        // eslint-disable-next-line react-hooks/purity
        fetch(`/api/admin/stats?t=${Date.now()}`).then(r => r.json()).then(d => { if (d.success) setStats(d.stats); });
      } else {
        alert('Failed to approve payment.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while approving.');
    }
    setApproving(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.dob || !formData.phone || !formData.email) {
      setError('Please fill all customer details');
      return;
    }
    if (!paymentVerified) {
      setError('Please verify the Soundbox payment first');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/pass/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, isCashier: true }),
      });
      const data = await res.json();

      if (res.ok) {
        setPassData(data);
      } else {
        setError(data.error || 'Failed to generate pass');
      }
    } catch (err) {
      setError('An error occurred');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError('');
    setSettingsSuccess('');
    try {
      const res = await fetch(`/api/cinema/${cinemaId}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (res.ok) {
        setSettingsSuccess('Cinema settings updated successfully!');
      } else {
        setSettingsError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setSettingsError('Connection error');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '800px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="title" style={{ textAlign: 'left', marginBottom: '0' }}>{userRole === 'OWNER' ? 'Owner Portal' : 'Cashier Portal'}</h1>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {userRole === 'OWNER' && (
            <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => setShowCashierTools(!showCashierTools)}>
              {showCashierTools ? 'Hide Cashier Mode' : '🧑‍💼 Open Cashier Mode'}
            </button>
          )}
          {(userRole === 'CASHIER' || showCashierTools) && (
            <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => setShowScanner(!showScanner)}>
              {showScanner ? 'Close Scanner' : '📷 Scan VIP Card'}
            </button>
          )}
          {userRole === 'ADMIN' && (
            <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => window.location.href = '/admin'}>
              ⚙️ Admin Dashboard
            </button>
          )}
          <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>


      {userRole === 'OWNER' && stats && (
        <div className="card animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem' }}>Detailed Analytics</h2>
          <div className="responsive-grid" style={{ marginBottom: '2rem' }}>
            <div className="stat-card" style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Total Active Cards</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.stats.totalCards}</div>
            </div>
            <div className="stat-card" style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Total Scans / Uses</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.stats.totalUses}</div>
            </div>
            <div className="stat-card" style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Total Revenue</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>
                {settings.currency === 'INR' ? '₹' : '$'}{stats.stats.totalRevenue.toLocaleString()}
              </div>
            </div>
            <div className="stat-card" style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Remaining Passes</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#fbbf24' }}>
                {(stats.stats.totalCards * 4) - stats.stats.totalUses}
              </div>
            </div>
          </div>
        </div>
      )}

      {userRole === 'OWNER' && stats && stats.recentPasses && (
        <div className="card animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem' }}>VIP Pass Holders</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '1rem', color: '#9ca3af' }}>Name</th>
                  <th style={{ padding: '1rem', color: '#9ca3af' }}>Phone</th>
                  <th style={{ padding: '1rem', color: '#9ca3af' }}>Uses Left</th>
                  <th style={{ padding: '1rem', color: '#9ca3af' }}>Purchase Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentPasses.map((pass: any) => (
                  <tr key={pass.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem' }}>{pass.name}</td>
                    <td style={{ padding: '1rem' }}>{pass.phone}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        background: pass.usesLeft > 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        color: pass.usesLeft > 0 ? 'var(--success)' : 'var(--danger)',
                        padding: '0.25rem 0.75rem', 
                        borderRadius: '999px',
                        fontWeight: 'bold'
                      }}>
                        {pass.usesLeft} / {pass.totalLimit}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', color: '#9ca3af' }}>
                      {new Date(pass.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {stats.recentPasses.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>
                      No pass holders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {userRole === 'OWNER' && (
        <div className="card animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem' }}>My Cinema Branding & Theme</h2>
          <p style={{ color: '#9ca3af', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Customize your specific cinema&apos;s landing page and pass price.</p>
          
          {settingsSuccess && <div style={{ color: 'var(--success)', marginBottom: '1rem', padding: '0.5rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px' }}>{settingsSuccess}</div>}
          {settingsError && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{settingsError}</div>}

          <form onSubmit={handleSaveSettings}>
            <div className="input-group">
              <label>Custom Pass Price</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <select 
                  value={settings.currency} 
                  onChange={(e) => setSettings({...settings, currency: e.target.value})}
                  style={{ width: '100px', padding: '1rem', borderRadius: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
                <input 
                  type="number" 
                  step="0.01"
                  value={settings.price} 
                  onChange={(e) => setSettings({...settings, price: parseFloat(e.target.value)})} 
                  style={{ flex: 1 }}
                />
              </div>
            </div>

            <div className="input-group">
              <label>Custom Banner Image URL</label>
              <input 
                type="text" 
                value={settings.customBannerUrl} 
                onChange={(e) => setSettings({...settings, customBannerUrl: e.target.value})} 
                placeholder="https://example.com/banner.jpg" 
              />
            </div>
            
            <div className="input-group">
              <label>Custom Logo Image URL</label>
              <input 
                type="text" 
                value={settings.customLogoUrl} 
                onChange={(e) => setSettings({...settings, customLogoUrl: e.target.value})} 
                placeholder="https://example.com/logo.png" 
              />
            </div>

            <div className="input-group">
              <label>Cinema Name</label>
              <input 
                type="text" 
                value={settings.name} 
                onChange={(e) => setSettings({...settings, name: e.target.value})} 
                placeholder="Fusion Cinemas" 
              />
            </div>

            <div className="input-group">
              <label>Cinema Address</label>
              <input 
                type="text" 
                value={settings.address} 
                onChange={(e) => setSettings({...settings, address: e.target.value})} 
                placeholder="bs. tandoor restarunt, nr, parul university, waghodia-vadodara road, vadodara" 
              />
            </div>

            <div className="input-group">
              <label>Google Maps Location Link</label>
              <input 
                type="url" 
                value={settings.googleMapsUrl} 
                onChange={(e) => setSettings({...settings, googleMapsUrl: e.target.value})} 
                placeholder="https://maps.app.goo.gl/..." 
              />
            </div>

            <div className="input-group">
              <label>Support Email Address</label>
              <input 
                type="email" 
                value={settings.supportEmail} 
                onChange={(e) => setSettings({...settings, supportEmail: e.target.value})} 
                placeholder="help@fusioncinemas.com" 
              />
            </div>

            <div className="input-group">
              <label>Payment UPI ID (To receive payments)</label>
              <input 
                type="text" 
                value={settings.upiId} 
                onChange={(e) => setSettings({...settings, upiId: e.target.value})} 
                placeholder="yourname@bank" 
              />
            </div>

            <div className="input-group">
              <label>Cinema WhatsApp Number (For Payment Screenshots)</label>
              <input 
                type="text" 
                value={settings.whatsappNumber} 
                onChange={(e) => setSettings({...settings, whatsappNumber: e.target.value})} 
                placeholder="+919876543210" 
              />
            </div>

            <div className="responsive-grid">
              <div className="input-group">
                <label>Theme Primary Color</label>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <input 
                    type="color" 
                    value={settings.themeColor} 
                    onChange={(e) => setSettings({...settings, themeColor: e.target.value})} 
                    style={{ width: '50px', height: '50px', padding: '0', background: 'transparent', border: 'none', cursor: 'pointer' }}
                  />
                  <input 
                    type="text" 
                    value={settings.themeColor} 
                    onChange={(e) => setSettings({...settings, themeColor: e.target.value})} 
                    placeholder="#fbbf24" 
                    style={{ flex: 1 }}
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Landing Page Theme Style</label>
                <select 
                  value={settings.themeStyle} 
                  onChange={(e) => setSettings({...settings, themeStyle: e.target.value})}
                  style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                >
                  <option value="DARK">Dark Mode (Default)</option>
                  <option value="LIGHT">Light Mode (Clean)</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-success" style={{ width: '100%', marginTop: '1rem' }}>
              Save Theme & Settings
            </button>
          </form>
        </div>
      )}

      {(userRole === 'CASHIER' || showCashierTools) && (
        <div style={{ borderTop: userRole === 'OWNER' ? '1px solid rgba(255,255,255,0.1)' : 'none', paddingTop: userRole === 'OWNER' ? '2rem' : '0' }}>
          {userRole === 'OWNER' && <h2 style={{ marginBottom: '1.5rem', color: '#9ca3af' }}>Cashier Tools (Manual Generation)</h2>}
          {showScanner ? (
            <div className="card animate-fade-in" style={{ marginBottom: '2rem' }}>
              <h2 style={{ textAlign: 'center', marginBottom: '1rem' }}>Scan VIP Pass</h2>
              <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '2rem' }}>Point your camera at the customer&apos;s QR Code.</p>
              <Scanner />
            </div>
          ) : !passData ? (
            <div className="responsive-grid">
              {/* Form Side */}
              <div className="card animate-fade-in">
                <h2 style={{ marginBottom: '1.5rem' }}>Customer Details</h2>
                <form onSubmit={handleGenerate}>
                  <div className="input-group">
                    <label>Full Name</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} />
                  </div>
                  <div className="input-group">
                    <label>Date of Birth</label>
                    <input type="date" name="dob" value={formData.dob} onChange={handleChange} />
                  </div>
                  <div className="input-group">
                    <label>Phone Number</label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange} />
                  </div>
                  <div className="input-group">
                    <label>Email Address</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} />
                  </div>
                </form>
              </div>

              {/* Payment Side */}
              <div className="card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Manual Payment</h2>
                <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '2rem' }}>
                  Verify payment via Soundbox, then toggle the switch below.
                </p>
                
                <div style={{ background: paymentVerified ? 'rgba(16, 185, 129, 0.1)' : 'var(--background)', border: `1px solid ${paymentVerified ? 'var(--success)' : 'var(--border)'}`, padding: '1.5rem', borderRadius: '12px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setPaymentVerified(!paymentVerified)}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: paymentVerified ? 'var(--success)' : 'var(--foreground)' }}>
                    {paymentVerified ? '✓ Payment Verified' : 'Click to Verify Payment'}
                  </div>
                </div>

                {error && <div style={{ color: 'var(--danger)', marginTop: '1.5rem', textAlign: 'center' }}>{error}</div>}

                <button className="btn btn-success" style={{ width: '100%', marginTop: 'auto', padding: '1rem', fontSize: '1.1rem' }} onClick={handleGenerate} disabled={loading || !paymentVerified}>
                  {loading ? 'Generating...' : 'Generate Pass'}
                </button>
              </div>
            </div>
          ) : (
            <div className="card animate-fade-in" style={{ textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
              <h2 style={{ color: 'var(--success)', marginBottom: '1rem' }}>Pass Generated Successfully</h2>
              <p style={{ marginBottom: '2rem' }}>The digital card has been sent to {passData.pass.name}.</p>
              
              <div className="pass-card" style={{ margin: '2rem auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div style={{ width: '40px', height: '30px', background: 'linear-gradient(135deg, #fbbf24, #d97706)', borderRadius: '6px', opacity: 0.8 }}></div>
                  <div style={{ color: '#fbbf24', fontSize: '0.8rem', fontWeight: 'bold', letterSpacing: '2px' }}>VIP MEMBER</div>
                </div>
                
                <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem', textAlign: 'left', color: '#fff' }}>{passData.pass.name}</h3>
                <div style={{ color: '#9ca3af', fontSize: '0.85rem', textAlign: 'left', marginBottom: '0.5rem', fontWeight: '600' }}>MONTHLY PASS</div>
                <p style={{ color: '#fbbf24', fontSize: '0.75rem', textAlign: 'left' }}>Valid at: {passData.pass.cinema?.name || 'Fusion Cinemas'}</p>
                
                <div className="pass-qr">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={passData.pass.qrCodeUrl} alt="QR Code" width="120" height="120" />
                </div>
                <p style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: '#9ca3af', letterSpacing: '2px' }}>ID: {passData.pass.id.split('-')[0].toUpperCase()}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '2rem' }}>
                <a 
                  href={`https://wa.me/${passData.pass.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${passData.pass.name}! \uD83C\uDFAC\n\nYour Monthly Cinema Pass is ready! You can view your Digital Card and QR code here:\n\n${typeof window !== 'undefined' ? window.location.origin : ''}/p/${passData.pass.id}\n\nPlease present this QR code at the entrance.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn" 
                  style={{ background: '#25D366' }}
                >
                  Send Pass to WhatsApp
                </a>

                <button className="btn" onClick={() => { setPassData(null); setFormData({name:'', dob:'', phone:'', email:''}); setPaymentVerified(false); }}>
                  Create Next Pass
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
