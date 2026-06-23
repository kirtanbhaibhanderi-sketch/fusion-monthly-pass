'use client';

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dashboard Data
  const [stats, setStats] = useState({ totalCards: 0, totalRevenue: 0, totalUses: 0 });
  const [chartData, setChartData] = useState<any[]>([]);
  const [recentPasses, setRecentPasses] = useState<any[]>([]);
  const [cinemas, setCinemas] = useState<any[]>([]);
  const [newCinemaName, setNewCinemaName] = useState('');
  const [userRole, setUserRole] = useState('ADMIN');
  const [userCinemaId, setUserCinemaId] = useState('');
  
  const [staff, setStaff] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({ username: '', password: '', cinemaId: '', role: 'CASHIER' });

  // Settings Form (Global & Cinema Specific)
  const [settings, setSettings] = useState({
    price: 449,
    currency: 'INR',
    upiId: '',
    newPin: '',
    customBannerUrl: '',
    customLogoUrl: '',
    whatsappNumber: '',
    address: '',
    googleMapsUrl: '',
    supportEmail: '',
    themeColor: '#fbbf24',
    themeStyle: 'DARK',
    cinemaName: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/admin/stats');
        const data = await res.json();
        if (res.ok) {
          setStats(data.stats);
          setChartData(data.chartData || []);
          setRecentPasses(data.recentPasses);
          if (data.role) setUserRole(data.role);
          if (data.cinemaId) setUserCinemaId(data.cinemaId);
        } else {
          window.location.href = '/login';
        }

        const cinemasRes = await fetch('/api/admin/cinemas');
        const cinemasData = await cinemasRes.json();
        if (cinemasRes.ok) {
          setCinemas(cinemasData.cinemas);
          if (data.role === 'OWNER') {
             // For owners, auto-select their cinema
             setNewStaff(prev => ({ ...prev, cinemaId: data.cinemaId, role: 'CASHIER' }));
             // Fetch their specific cinema settings
             if (data.cinemaId) {
               const cinemaSettingsRes = await fetch(`/api/cinema/${data.cinemaId}/settings`);
               const cinemaSettingsData = await cinemaSettingsRes.json();
               if (cinemaSettingsData.success) {
                 setSettings(prev => ({
                   ...prev,
                   price: cinemaSettingsData.cinema.price || 449,
                   currency: cinemaSettingsData.cinema.currency || 'INR',
                   customBannerUrl: cinemaSettingsData.cinema.customBannerUrl || '',
                   customLogoUrl: cinemaSettingsData.cinema.customLogoUrl || '',
                   whatsappNumber: cinemaSettingsData.cinema.whatsappNumber || '',
                   address: cinemaSettingsData.cinema.address || '',
                   googleMapsUrl: cinemaSettingsData.cinema.googleMapsUrl || '',
                   supportEmail: cinemaSettingsData.cinema.supportEmail || '',
                   themeColor: cinemaSettingsData.cinema.themeColor || '#fbbf24',
                   themeStyle: cinemaSettingsData.cinema.themeStyle || 'DARK',
                   upiId: cinemaSettingsData.cinema.upiId || prev.upiId,
                   cinemaName: cinemaSettingsData.cinema.name || ''
                 }));
               }
             }
          } else if (cinemasData.cinemas.length > 0) {
            setNewStaff(prev => ({ ...prev, cinemaId: cinemasData.cinemas[0].id }));
          }
        }

        const staffRes = await fetch('/api/admin/staff');
        const staffData = await staffRes.json();
        if (staffRes.ok) setStaff(staffData.staff);

        const settingsRes = await fetch('/api/admin/settings');
        const settingsData = await settingsRes.json();
        setSettings(prev => ({ ...prev, price: settingsData.price, currency: settingsData.currency, upiId: settingsData.upiId }));
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, []);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      if (userRole === 'OWNER') {
        // Update Owner Settings
        const res = await fetch(`/api/cinema/${userCinemaId}/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            price: settings.price,
            currency: settings.currency,
            customBannerUrl: settings.customBannerUrl,
            customLogoUrl: settings.customLogoUrl,
            whatsappNumber: settings.whatsappNumber,
            address: settings.address,
            googleMapsUrl: settings.googleMapsUrl,
            supportEmail: settings.supportEmail,
            themeColor: settings.themeColor,
            themeStyle: settings.themeStyle,
            upiId: settings.upiId,
            name: settings.cinemaName
          })
        });
        const data = await res.json();
        if (res.ok) {
          setSuccess('Cinema settings updated successfully!');
        } else {
          setError(data.error || 'Failed to update settings');
        }
      } else {
        // Update Global Settings
        const res = await fetch('/api/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            newPrice: settings.price,
            newCurrency: settings.currency,
            newUpiId: settings.upiId,
          })
        });
        const data = await res.json();
  
        if (res.ok) {
          setSuccess('Settings updated successfully!');
        } else {
          setError(data.error || 'Failed to update settings');
        }
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleAddCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCinemaName) return;
    setLoading(true);
    
    try {
      const res = await fetch('/api/admin/cinemas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCinemaName })
      });
      const data = await res.json();
      if (res.ok) {
        setCinemas([...cinemas, data.cinema]);
        setNewCinemaName('');
        setSuccess('Cinema added successfully!');
      } else {
        setError(data.error || 'Failed to add cinema');
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaff.username || !newStaff.password || !newStaff.cinemaId) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStaff)
      });
      const data = await res.json();
      if (res.ok) {
        // Optimistically add to staff list, we need to find the cinema name to display it
        const assignedCinema = cinemas.find(c => c.id === newStaff.cinemaId);
        setStaff([{ ...data.user, cinema: assignedCinema }, ...staff]);
        setNewStaff({ username: '', password: '', cinemaId: userRole === 'OWNER' ? userCinemaId : (cinemas[0]?.id || ''), role: 'CASHIER' });
        setSuccess('Account added successfully!');
      } else {
        setError(data.error || 'Failed to add cashier');
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleCopyLink = (cinemaId: string) => {
    const url = `${window.location.origin}/?cinemaId=${cinemaId}`;
    navigator.clipboard.writeText(url);
    setSuccess('Link copied to clipboard!');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  return (
    <div className="container" style={{ paddingTop: '4rem', paddingBottom: '4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="title">{userRole === 'OWNER' ? 'Cinema Owner Dashboard' : 'Admin Control Center'}</h1>
          <p className="subtitle">Monitor revenue and manage your location</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <a href="/api/admin/export" download className="btn btn-success" style={{ background: '#10b981', borderColor: '#10b981' }}>⬇️ Export Data (CSV)</a>
          <button className="btn btn-secondary" onClick={() => window.location.href = '/cashier'}>Go to Cashier</button>
          <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <div className="responsive-grid" style={{ gap: '2rem', alignItems: 'start' }}>
        
        {/* Left Column: Analytics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Revenue Overview</h3>
            <div className="pass-stats" style={{ borderTop: 'none', padding: 0, margin: 0, justifyContent: 'space-between' }}>
              <div className="stat-box">
                <div className="stat-value" style={{ color: 'var(--success)' }}>
                  {settings.currency === 'INR' ? '₹' : '$'}{stats.totalRevenue.toLocaleString()}
                </div>
                <div className="stat-label">Total Revenue</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">{stats.totalCards}</div>
                <div className="stat-label">Cards Sold</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">{stats.totalUses}</div>
                <div className="stat-label">Movies Watched</div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>7-Day Revenue Trend</h3>
            <div style={{ width: '100%', height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis dataKey="date" stroke="#9ca3af" axisLine={false} tickLine={false} />
                  <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} tickFormatter={(value) => `${settings.currency === 'INR' ? '₹' : '$'}${value}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ color: '#fbbf24' }}
                    labelStyle={{ color: '#9ca3af', marginBottom: '0.5rem' }}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#fbbf24" strokeWidth={3} dot={{ fill: '#fbbf24', r: 4 }} activeDot={{ r: 6 }} name="Revenue" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Full Transaction Ledger</h3>
            <div style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '1rem' }}>
              {recentPasses.length === 0 ? (
                <p style={{ color: '#9ca3af' }}>No cards sold yet.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {recentPasses.map((pass: any) => (
                    <li key={pass.id} style={{ padding: '1rem 0', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: '500' }}>{pass.name}</div>
                        <div style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
                          {pass.email} 
                          {pass.cinema ? ` | 📍 ${pass.cinema.name}` : ''}
                          {pass.cashier ? ` (Issued by: ${pass.cashier.username})` : ''}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 'bold', color: 'var(--success)' }}>{settings.currency === 'INR' ? '₹' : '$'}{pass.pricePaid}</div>
                        <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{new Date(pass.createdAt).toLocaleDateString()}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Settings & Cinemas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Cinema Locations</h3>
            
            {userRole === 'ADMIN' && (
              <form onSubmit={handleAddCinema} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                <input 
                  type="text" 
                  value={newCinemaName} 
                  onChange={(e) => setNewCinemaName(e.target.value)} 
                  placeholder="New Cinema Name" 
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                />
                <button type="submit" className="btn btn-secondary" disabled={loading}>Add</button>
              </form>
            )}

            {cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).length === 0 ? (
              <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>No cinemas available.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).map(cinema => (
                  <li key={cinema.id} style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', marginBottom: '1rem', background: 'rgba(0,0,0,0.2)' }}>
                    <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>{cinema.name}</div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', flex: 1 }} onClick={() => handleCopyLink(cinema.id)}>
                        Copy Share Link
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', flex: 1 }} onClick={() => {
                        const data = encodeURIComponent(`${window.location.origin}/?cinemaId=${cinema.id}`);
                        window.open(`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${data}`);
                      }}>
                        Print QR Code
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>{userRole === 'OWNER' ? 'My Cinema Branding' : 'Global Settings'}</h3>
          
          {success && <div style={{ color: 'var(--success)', marginBottom: '1rem', padding: '0.5rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px' }}>{success}</div>}
          {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}

          <form onSubmit={handleUpdateSettings}>
            <div className="input-group">
              <label>{userRole === 'OWNER' ? 'Custom Pass Price' : 'Global Monthly Pass Price'}</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <select 
                  value={settings.currency} 
                  onChange={(e) => setSettings({...settings, currency: e.target.value})}
                  style={{ width: '100px', padding: '1rem', borderRadius: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontFamily: 'inherit' }}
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

            {userRole === 'ADMIN' && (
              <>
                <div className="input-group">
                  <label>Receiving UPI ID / Bank Tag</label>
                  <input 
                    type="text" 
                    value={settings.upiId} 
                    onChange={(e) => setSettings({...settings, upiId: e.target.value})} 
                    placeholder="samparkpandya@okaxis" 
                  />
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.5rem' }}>This updates the checkout QR code instantly.</p>
                </div>

                <div className="input-group">
                  <label>Update Password</label>
                  <input 
                    type="password" 
                    value={settings.newPin} 
                    onChange={(e) => setSettings({...settings, newPin: e.target.value})} 
                    placeholder="Database password mgmt not implemented in this demo" 
                    disabled
                  />
                </div>
              </>
            )}

            {userRole === 'OWNER' && (
              <>
                <div className="input-group">
                  <label>Cinema Name</label>
                  <input 
                    type="text" 
                    value={settings.cinemaName} 
                    onChange={(e) => setSettings({...settings, cinemaName: e.target.value})} 
                    placeholder="Enter Cinema Name" 
                  />
                </div>
                <div className="input-group">
                  <label>Receiving UPI ID / Bank Tag</label>
                  <input 
                    type="text" 
                    value={settings.upiId} 
                    onChange={(e) => setSettings({...settings, upiId: e.target.value})} 
                    placeholder="e.g. yourupi@bank" 
                  />
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.5rem' }}>This updates the checkout QR code for your specific cinema instantly.</p>
                </div>
                <div className="input-group">
                  <label>WhatsApp Contact Number</label>
                  <input 
                    type="text" 
                    value={settings.whatsappNumber} 
                    onChange={(e) => setSettings({...settings, whatsappNumber: e.target.value})} 
                    placeholder="e.g. +91 9876543210" 
                  />
                </div>
                <div className="input-group">
                  <label>Support Email</label>
                  <input 
                    type="email" 
                    value={settings.supportEmail} 
                    onChange={(e) => setSettings({...settings, supportEmail: e.target.value})} 
                    placeholder="support@yourcinema.com" 
                  />
                </div>
                <div className="input-group">
                  <label>Physical Address</label>
                  <textarea 
                    value={settings.address} 
                    onChange={(e) => setSettings({...settings, address: e.target.value})} 
                    placeholder="123 Main Street..." 
                    style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontFamily: 'inherit', minHeight: '80px' }}
                  />
                </div>
                <div className="input-group">
                  <label>Google Maps URL</label>
                  <input 
                    type="text" 
                    value={settings.googleMapsUrl} 
                    onChange={(e) => setSettings({...settings, googleMapsUrl: e.target.value})} 
                    placeholder="https://maps.google.com/..." 
                  />
                </div>
                <div className="input-group">
                  <label>Theme Color</label>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <input 
                      type="color" 
                      value={settings.themeColor} 
                      onChange={(e) => setSettings({...settings, themeColor: e.target.value})} 
                      style={{ width: '60px', height: '60px', cursor: 'pointer', padding: '0', border: 'none', background: 'transparent', borderRadius: '12px' }}
                    />
                    <span style={{ fontFamily: 'monospace' }}>{settings.themeColor}</span>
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
              </>
            )}

            <button type="submit" className="btn btn-success" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
              {loading ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* Staff Management */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Staff Management</h3>
          <p style={{ fontSize: '0.9rem', color: '#9ca3af', marginBottom: '1rem' }}>Create cashier accounts and assign them to a cinema.</p>
          
          <form onSubmit={handleAddStaff} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            <input 
              type="text" 
              value={newStaff.username} 
              onChange={(e) => setNewStaff({...newStaff, username: e.target.value})} 
              placeholder="Username" 
              className="input-group"
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
            />
            <input 
              type="password" 
              value={newStaff.password} 
              onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} 
              placeholder="Password" 
              className="input-group"
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
            />
            <select 
              value={newStaff.role} 
              onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
            >
              <option value="CASHIER">Cashier Role</option>
              {userRole === 'ADMIN' && <option value="OWNER">Owner Role</option>}
            </select>
            <select 
              value={newStaff.cinemaId} 
              onChange={(e) => setNewStaff({...newStaff, cinemaId: e.target.value})}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
              disabled={userRole === 'OWNER'}
            >
              {cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button type="submit" className="btn btn-secondary" disabled={loading || cinemas.length === 0}>Add Account</button>
          </form>

          <ul style={{ listStyle: 'none', padding: 0 }}>
            {staff.map((member: any) => (
              <li key={member.id} style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', marginBottom: '1rem', background: 'rgba(0,0,0,0.2)', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: '600' }}>{member.username} <span style={{fontSize: '0.7rem', background: member.role === 'OWNER' ? '#3b82f6' : '#10b981', padding: '2px 6px', borderRadius: '4px', marginLeft: '0.5rem'}}>{member.role}</span></div>
                  <div style={{ fontSize: '0.8rem', color: '#fbbf24' }}>📍 {member.cinema?.name || 'Unassigned'}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      </div>
    </div>
  );
}
