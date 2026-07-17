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
  const [newStaff, setNewStaff] = useState({ username: '', password: '', email: '', cinemaId: '', role: 'CASHIER' });
  const [activeTab, setActiveTab] = useState('OVERVIEW'); // OVERVIEW, LOCATIONS, SETTINGS, GREETINGS

  // Greetings State
  const [greetings, setGreetings] = useState<any[]>([]);
  const [newGreetingMovie, setNewGreetingMovie] = useState('');
  const [newGreetingMessage, setNewGreetingMessage] = useState('');
  // Settings Form (Global & Cinema Specific)
  const [settings, setSettings] = useState({
    price: 449,
    currency: 'INR',
    upiId: '',
    newPin: '',
    whatsappNumber: '',
    address: '',
    googleMapsUrl: '',
    supportEmail: '',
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
                   whatsappNumber: cinemaSettingsData.cinema.whatsappNumber || '',
                   address: cinemaSettingsData.cinema.address || '',
                   googleMapsUrl: cinemaSettingsData.cinema.googleMapsUrl || '',
                   supportEmail: cinemaSettingsData.cinema.supportEmail || '',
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

        const greetingsRes = await fetch('/api/admin/greetings');
        const greetingsData = await greetingsRes.json();
        if (greetingsRes.ok) setGreetings(greetingsData.greetings || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, []);

  // Clear toasts after 4 seconds
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess('');
        setError('');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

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
            whatsappNumber: settings.whatsappNumber,
            address: settings.address,
            googleMapsUrl: settings.googleMapsUrl,
            supportEmail: settings.supportEmail,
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
            whatsappNumber: settings.whatsappNumber,
            cinemaName: settings.cinemaName,
            address: settings.address,
            supportEmail: settings.supportEmail,
            googleMapsUrl: settings.googleMapsUrl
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

  const handleDeleteCinema = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this cinema? This cannot be undone.')) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/cinemas', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const data = await res.json();
      if (res.ok) {
        setCinemas(cinemas.filter(c => c.id !== id));
        setSuccess('Cinema deleted successfully');
      } else {
        setError(data.error || 'Failed to delete cinema');
      }
    } catch {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleDeleteStaff = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this staff account?')) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const data = await res.json();
      if (res.ok) {
        setStaff(staff.filter(s => s.id !== id));
        setSuccess('Staff account deleted successfully');
      } else {
        setError(data.error || 'Failed to delete staff');
      }
    } catch {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleAddCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCinemaName) {
      setError('Cinema name is required');
      return;
    }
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

  const handleAddGreeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGreetingMovie || !newGreetingMessage) {
      setError('Movie name and message are required');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/greetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movieName: newGreetingMovie, message: newGreetingMessage })
      });
      const data = await res.json();
      if (res.ok) {
        // Replace existing greeting for the same movie if it exists, otherwise add new
        setGreetings(prev => {
          const existingIndex = prev.findIndex(g => g.movieName === data.greeting.movieName);
          if (existingIndex >= 0) {
            const newGreetings = [...prev];
            newGreetings[existingIndex] = data.greeting;
            return newGreetings;
          }
          return [data.greeting, ...prev];
        });
        setNewGreetingMovie('');
        setNewGreetingMessage('');
        setSuccess('Greeting saved successfully!');
      } else {
        setError(data.error || 'Failed to save greeting');
      }
    } catch {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleDeleteGreeting = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this greeting?')) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/greetings?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setGreetings(greetings.filter(g => g.id !== id));
        setSuccess('Greeting deleted successfully');
      } else {
        setError(data.error || 'Failed to delete greeting');
      }
    } catch {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaff.username || !newStaff.password || !newStaff.cinemaId || !newStaff.email) {
      setError('All fields are required');
      return;
    }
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
        setNewStaff({ username: '', password: '', email: '', cinemaId: userRole === 'OWNER' ? userCinemaId : (cinemas[0]?.id || ''), role: 'CASHIER' });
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
    <div className="flex admin-style-1">
      <style dangerouslySetInnerHTML={{__html: `
        .sidebar-btn { transition: all 0.2s; }
        .sidebar-btn:hover { background-color: rgba(255,255,255,0.05); color: #f8fafc !important; }
        .ux-input { transition: all 0.2s; }
        .ux-input:focus { border-color: #fbbf24 !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; outline: none; }
        .stat-card { transition: all 0.3s ease; }
        .stat-card:hover { transform: translateY(-5px); box-shadow: 0 15px 35px rgba(0,0,0,0.6); border-color: rgba(251, 191, 36, 0.3) !important; }
        .admin-glass-panel { background: rgba(15, 23, 42, 0.4) !important; backdrop-filter: blur(20px) !important; border: 1px solid rgba(255,255,255,0.05) !important; box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3) !important; transition: all 0.3s ease; border-radius: 24px; padding: 2rem; }
        .admin-glass-panel:hover { border-color: rgba(255,255,255,0.15) !important; }
        @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}} />
      {/* Sidebar Navigation */}
      <aside className="flex flex-col admin-style-2">
        <div className="mb-3rem admin-style-3">
          <h2 className="admin-style-4">
            {userRole === 'OWNER' ? '🎬 CINEMA HQ' : '⚙️ FUSION ADMIN'}
          </h2>
          <p className="mt-0-5rem admin-style-5">Management Console</p>
        </div>

        <nav className="admin-style-6">
          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('OVERVIEW')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'OVERVIEW' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'OVERVIEW' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'OVERVIEW' ? '700' : '500',
            }}
          >
            📊 Dashboard Overview
          </button>
          
          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('LOCATIONS')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'LOCATIONS' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'LOCATIONS' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'LOCATIONS' ? '700' : '500',
            }}
          >
            📍 Locations & Staff
          </button>

          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('SETTINGS')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'SETTINGS' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'SETTINGS' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'SETTINGS' ? '700' : '500',
            }}
          >
            🎨 Branding & Settings
          </button>

          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('GREETINGS')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'GREETINGS' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'GREETINGS' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'GREETINGS' ? '700' : '500',
            }}
          >
            ✉️ Email Greetings
          </button>
        </nav>

        <div className="admin-style-7">
          <button className="portal-btn portal-btn-secondary admin-style-8" onClick={() => window.location.href = '/cashier'}>
            Go to Cashier Portal
          </button>
          <button className="portal-btn portal-btn-danger admin-style-9" onClick={handleLogout}>
            Logout Securely
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="admin-style-10">
        
        {/* Decorative Background Glow */}
        <div className="admin-style-11"></div>
        <div className="admin-style-12"></div>

        <div className="admin-style-13">
          
          <header className="flex-center mb-4 admin-style-14">
            <div>
              <h1 className="admin-style-15">
                {activeTab === 'OVERVIEW' && 'Financial Overview'}
                {activeTab === 'LOCATIONS' && 'Locations & Staff Management'}
                {activeTab === 'SETTINGS' && 'System Configuration'}
                {activeTab === 'GREETINGS' && 'Automated Email Greetings'}
              </h1>
              <p className="admin-style-16">
                {activeTab === 'OVERVIEW' && 'Real-time revenue analytics and transaction history.'}
                {activeTab === 'LOCATIONS' && 'Manage your cinema branches and cashier accounts.'}
                {activeTab === 'SETTINGS' && 'Customize your checkout experience and landing page.'}
                {activeTab === 'GREETINGS' && 'Create personalized email messages for specific movies.'}
              </p>
            </div>
            {activeTab === 'OVERVIEW' && (
              <a href="/api/admin/export" download className="portal-btn portal-btn-primary admin-style-17">
                ⬇️ Export CSV Data
              </a>
            )}
          </header>

          {/* OVERVIEW TAB */}
          {activeTab === 'OVERVIEW' && (
            <div className="animate-fade-in admin-style-18">
              
              {/* Premium Stat Cards */}
              <div className="admin-style-19">
                <div className="stat-card admin-style-20">
                  <div className="admin-style-21">Total Revenue</div>
                  <div className="admin-style-22">
                    {settings.currency === 'INR' ? '₹' : '$'}{stats.totalRevenue.toLocaleString()}
                  </div>
                </div>
                
                <div className="stat-card admin-style-23">
                  <div className="admin-style-24">Cards Sold</div>
                  <div className="admin-style-25">
                    {stats.totalCards.toLocaleString()}
                  </div>
                </div>

                <div className="stat-card admin-style-26">
                  <div className="admin-style-27">Total Scans / Uses</div>
                  <div className="admin-style-28">
                    {stats.totalUses.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Chart & Ledger Grid */}
              <div className="admin-style-29">
                
                <div className="admin-glass-panel admin-style-30">
                  <h3 className="admin-style-31">Revenue Trend (Last 7 Days)</h3>
                  <div className="admin-style-32">
                    <ResponsiveContainer width="100%" height="100%" minHeight={0} minWidth={0}>
                      <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="date" stroke="#64748b" axisLine={false} tickLine={false} dy={10} fontSize={12} />
                        <YAxis stroke="#64748b" axisLine={false} tickLine={false} dx={-10} fontSize={12} tickFormatter={(value) => `${settings.currency === 'INR' ? '₹' : '$'}${value}`} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.8)' }}
                          itemStyle={{ color: '#fbbf24', fontWeight: 'bold' }}
                          labelStyle={{ color: '#94a3b8', marginBottom: '0.5rem' }}
                        />
                        <Line type="monotone" dataKey="revenue" stroke="#fbbf24" strokeWidth={4} dot={{ fill: '#fbbf24', r: 4, strokeWidth: 0 }} activeDot={{ r: 8, stroke: 'rgba(251, 191, 36, 0.3)', strokeWidth: 4 }} name="Revenue" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="admin-glass-panel admin-style-33">
                  <h3 className="admin-style-34">Recent Transactions</h3>
                  <div className="admin-style-35">
                    {recentPasses.length === 0 ? (
                      <div className="admin-style-36">No transactions yet.</div>
                    ) : (
                      <ul className="admin-style-37">
                        {recentPasses.map((pass: any) => (
                          <li key={pass.id} className="admin-style-38">
                            <div className="admin-style-39">
                              <div className="admin-style-40">
                                {pass.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="admin-style-41">{pass.name}</div>
                                <div className="admin-style-42">
                                  {pass.cinema ? pass.cinema.name : 'Online Checkout'}
                                  {pass.razorpayPaymentId && (
                                    <span style={{ display: 'block', fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem', fontFamily: 'monospace' }}>
                                      TXN: {pass.razorpayPaymentId}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="admin-style-43">
                              <div className="admin-style-44">+{settings.currency === 'INR' ? '₹' : '$'}{pass.pricePaid}</div>
                              <div className="admin-style-45">{new Date(pass.createdAt).toLocaleDateString()}</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* LOCATIONS & STAFF TAB */}
          {activeTab === 'LOCATIONS' && (
            <div className="animate-fade-in admin-style-46">
              
              <div className="admin-style-47">
                <div className="admin-glass-panel">
                  <h3 className="admin-style-48">
                    📍 Cinema Locations
                  </h3>
                  
                  {userRole === 'ADMIN' && (
                    <form onSubmit={handleAddCinema} className="admin-style-49">
                      <input 
                        className="ux-input admin-style-97"
                        type="text" 
                        value={newCinemaName} 
                        onChange={(e) => setNewCinemaName(e.target.value)} 
                        placeholder="Add New Cinema Branch..."
                      />
                      <button type="submit" style={{ flex: '1 1 auto', minWidth: '200px', padding: '1rem 2rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', border: 'none', cursor: 'pointer', transition: 'all 0.2s', opacity: loading ? 0.7 : 1 }} disabled={loading}>
                        {loading ? 'Adding...' : 'Add Branch'}
                      </button>
                    </form>
                  )}

                  <div className="admin-style-50">
                    {cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).length === 0 ? (
                      <div className="admin-style-51">No cinemas registered yet.</div>
                    ) : (
                      cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).map(cinema => (
                        <div key={cinema.id} className="admin-style-52">
                          <div className="admin-style-53">{cinema.name}</div>
                          <div className="admin-style-54">
                            <button className="portal-btn portal-btn-secondary admin-style-55" onClick={() => handleCopyLink(cinema.id)}>
                              📋 Copy Checkout Link
                            </button>
                            <a className="portal-btn portal-btn-secondary admin-style-56" href={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(typeof window !== 'undefined' ? `${window.location.origin}/?cinemaId=${cinema.id}` : '')}`} target="_blank" rel="noopener noreferrer">
                              🖨️ Print Desk QR Code
                            </a>
                            {userRole === 'ADMIN' && (
                              <button className="portal-btn portal-btn-danger admin-style-57" onClick={() => handleDeleteCinema(cinema.id)}>
                                🗑️ Delete
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="admin-style-58">
                <div className="admin-glass-panel">
                  <h3 className="admin-style-59">
                    👥 Staff Directory
                  </h3>
                  
                  <form onSubmit={handleAddStaff} className="admin-style-60">
                    <div>
                      <p className="admin-style-61">Create a new staff login credential.</p>
                      <div className="admin-style-62">
                        <input 
                          className="ux-input admin-style-98"
                          type="text" 
                          value={newStaff.username} 
                          onChange={(e) => setNewStaff({...newStaff, username: e.target.value})} 
                          placeholder="Username"
                        />
                        <input 
                          className="ux-input admin-style-99"
                          type="password" 
                          value={newStaff.password} 
                          onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} 
                          placeholder="Password"
                        />
                        <input 
                          className="ux-input admin-style-100"
                          type="email" 
                          value={newStaff.email} 
                          onChange={(e) => setNewStaff({...newStaff, email: e.target.value})} 
                          placeholder="Email (for password reset)"
                          required
                        />
                        <select 
                          className="ux-input admin-style-63"
                          value={newStaff.role} 
                          onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}
                        >
                          <option value="CASHIER">Cashier</option>
                          {userRole === 'ADMIN' && <option value="OWNER">Owner</option>}
                        </select>
                        <select 
                          className="ux-input admin-style-64"
                          value={newStaff.cinemaId} 
                          onChange={(e) => setNewStaff({...newStaff, cinemaId: e.target.value})}
                          disabled={userRole === 'OWNER'}
                        >
                          {cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <button type="submit" style={{ width: '100%', padding: '1rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', fontSize: '1.05rem', border: 'none', cursor: 'pointer', transition: 'all 0.2s', opacity: (loading || cinemas.length === 0) ? 0.7 : 1 }} disabled={loading || cinemas.length === 0}>
                      {loading ? 'Processing...' : 'Create Staff Account'}
                    </button>
                  </form>

                  <div className="admin-style-65">
                    {staff.length === 0 ? (
                      <div className="admin-style-66">No staff created yet.</div>
                    ) : (
                      staff.map((member: any) => (
                        <div key={member.id} className="admin-style-67">
                          <div>
                            <div className="admin-style-68">
                              {member.username} 
                              <span style={{fontSize: '0.65rem', background: member.role === 'OWNER' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)', color: member.role === 'OWNER' ? '#60a5fa' : '#34d399', padding: '4px 8px', borderRadius: '999px', letterSpacing: '1px'}}>{member.role}</span>
                            </div>
                            <div className="admin-style-69">📍 {member.cinema?.name || 'Unassigned'}</div>
                          </div>
                          <div>
                            <button onClick={() => handleDeleteStaff(member.id)} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0.7'} title="Delete Staff Account" className="admin-style-70">
                              🗑️
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'SETTINGS' && (
            <div className="animate-fade-in flex-col admin-style-71">
              <div className="admin-glass-panel">
                
                <form onSubmit={handleUpdateSettings}>
                  <div className="admin-settings-grid">
                    
                    {/* General Settings Column */}
                    <div className="flex-col admin-style-72">
                      <h4 className="admin-section-title">General & Financial</h4>
                      
                      <div className="admin-form-group">
                        <label className="admin-label">Cinema Name</label>
                        <input type="text" className="admin-input" value={settings.cinemaName} onChange={(e) => setSettings({...settings, cinemaName: e.target.value})} placeholder="e.g. Fusion Cinemas" />
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Pass Price & Currency</label>
                        <div className="flex-center admin-style-73">
                          <select className="admin-input admin-style-74" value={settings.currency} onChange={(e) => setSettings({...settings, currency: e.target.value})}>
                            <option value="INR">INR (₹)</option>
                            <option value="USD">USD ($)</option>
                            <option value="EUR">EUR (€)</option>
                          </select>
                          <input type="number" step="0.01" className="admin-input" value={settings.price} onChange={(e) => setSettings({...settings, price: parseFloat(e.target.value)})} />
                        </div>
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Receiving UPI ID / Bank Tag</label>
                        <input type="text" className="admin-input" value={settings.upiId} onChange={(e) => setSettings({...settings, upiId: e.target.value})} placeholder="e.g. yourupi@bank" />
                        <p className="admin-style-75">Used to generate the auto-pay QR code on checkout.</p>
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Physical Address</label>
                        <textarea className="admin-input admin-textarea" value={settings.address} onChange={(e) => setSettings({...settings, address: e.target.value})} placeholder="Full address..." />
                      </div>
                      
                      <div className="admin-form-group">
                        <label className="admin-label">Google Maps Location URL</label>
                        <input type="url" className="admin-input" value={settings.googleMapsUrl} onChange={(e) => setSettings({...settings, googleMapsUrl: e.target.value})} placeholder="https://maps.google.com/..." />
                      </div>

                    </div>

                    {/* Contact Info Column */}
                    <div className="flex-col admin-style-76">
                      <h4 className="admin-section-title">Contact Info</h4>

                      <div className="admin-form-group">
                        <label className="admin-label">WhatsApp Support Number</label>
                        <input type="text" className="admin-input" value={settings.whatsappNumber} onChange={(e) => setSettings({...settings, whatsappNumber: e.target.value})} placeholder="+91..." />
                      </div>
                      
                      <div className="admin-form-group">
                        <label className="admin-label">Support Email</label>
                        <input type="email" className="admin-input" value={settings.supportEmail} onChange={(e) => setSettings({...settings, supportEmail: e.target.value})} placeholder="support@..." />
                      </div>

                    </div>
                  </div>

                  <div className="admin-style-77">
                    <button type="submit" style={{ padding: '1rem 3rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', fontSize: '1.1rem', border: 'none', cursor: 'pointer', boxShadow: '0 4px 20px rgba(251, 191, 36, 0.4)', transition: 'all 0.2s', opacity: loading ? 0.7 : 1 }} disabled={loading}>
                      {loading ? 'Saving Configuration...' : 'Save All Settings'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* GREETINGS TAB */}
          {activeTab === 'GREETINGS' && (
            <div className="animate-fade-in admin-style-78">
              <div className="admin-glass-panel">
                <h2 className="admin-style-79">Create New Greeting</h2>
                <form onSubmit={handleAddGreeting} className="admin-style-80">
                  <div>
                    <label className="admin-style-81">Movie Name</label>
                    <input 
                      type="text" 
                      className="admin-input" 
                      placeholder="e.g. Deadpool & Wolverine (or 'default')"
                      value={newGreetingMovie} 
                      onChange={e => setNewGreetingMovie(e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="admin-style-82">Email Message</label>
                    <textarea 
                      className="admin-input admin-style-101" 
                      placeholder="Hi {{NAME}}, time for maximum effort! You checked in at {{TIME}}."
                      value={newGreetingMessage} 
                      onChange={e => setNewGreetingMessage(e.target.value)}
                      rows={4}
                    />
                    <div className="admin-style-83">
                      Available tags: <code className="admin-style-84">{`{{NAME}}`}</code>, <code className="admin-style-85">{`{{MOVIE}}`}</code>, <code className="admin-style-86">{`{{TIME}}`}</code>
                    </div>
                  </div>
                  <button type="submit" className="portal-btn portal-btn-primary admin-style-87" disabled={loading}>
                    {loading ? 'Saving...' : 'Save Greeting'}
                  </button>
                </form>
              </div>

              <div className="admin-glass-panel">
                <h2 className="admin-style-88">Active Greetings</h2>
                <div className="admin-style-89">
                  {greetings.length === 0 ? (
                    <div className="admin-style-90">
                      No custom greetings found. Add one above!
                    </div>
                  ) : (
                    greetings.map((g) => (
                      <div key={g.id} className="admin-style-91">
                        <div className="admin-style-92">
                          <div className="admin-style-93">{g.movieName}</div>
                          <div className="admin-style-94">{g.message}</div>
                        </div>
                        <button 
                          onClick={() => handleDeleteGreeting(g.id)}
                          className="portal-btn portal-btn-danger admin-style-95"
                        >
                          Delete
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Toast Notifications */}
      {(success || error) && (
        <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9999, padding: '1rem 1.5rem', borderRadius: '12px', background: success ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)', color: '#fff', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', gap: '0.75rem', animation: 'slideInRight 0.3s ease-out' }}>
          {success ? '✅' : '❌'} <span className="admin-style-96">{success || error}</span>
        </div>
      )}
    </div>
  );
}
