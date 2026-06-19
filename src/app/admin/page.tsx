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
  
  const [staff, setStaff] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({ username: '', password: '', cinemaId: '' });

  // Settings Form
  const [settings, setSettings] = useState({
    price: 449,
    currency: 'INR',
    upiId: '',
    newPin: ''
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
        } else {
          window.location.href = '/login';
        }

        const cinemasRes = await fetch('/api/admin/cinemas');
        const cinemasData = await cinemasRes.json();
        if (cinemasRes.ok) {
          setCinemas(cinemasData.cinemas);
          if (cinemasData.cinemas.length > 0) {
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
        setNewStaff({ username: '', password: '', cinemaId: cinemas[0]?.id || '' });
        setSuccess('Cashier added successfully!');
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
          <h1 className="title">Admin Control Center</h1>
          <p className="subtitle">Monitor revenue and manage pricing</p>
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

            {cinemas.length === 0 ? (
              <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>No cinemas added yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {cinemas.map(cinema => (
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
          <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>System Settings</h3>
          
          {success && <div style={{ color: 'var(--success)', marginBottom: '1rem', padding: '0.5rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px' }}>{success}</div>}
          {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}

          <form onSubmit={handleUpdateSettings}>
            <div className="input-group">
              <label>Monthly Pass Price</label>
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
              value={newStaff.cinemaId} 
              onChange={(e) => setNewStaff({...newStaff, cinemaId: e.target.value})}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
            >
              {cinemas.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button type="submit" className="btn btn-secondary" disabled={loading || cinemas.length === 0}>Add Cashier</button>
          </form>

          <ul style={{ listStyle: 'none', padding: 0 }}>
            {staff.map((member: any) => (
              <li key={member.id} style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', marginBottom: '1rem', background: 'rgba(0,0,0,0.2)', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: '600' }}>{member.username}</div>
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
