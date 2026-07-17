'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

const Scanner = dynamic(() => import('./Scanner'), { ssr: false });

export default function CashierPage() {
  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    phone: '',
    email: '',
  });

  const [paymentVerified, setPaymentVerified] = useState(false);
  const [isComplimentary, setIsComplimentary] = useState(false);
  const [customLimit, setCustomLimit] = useState(4);
  const [passData, setPassData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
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

  // Staff Management State
  const [staffList, setStaffList] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({ username: '', password: '' });
  const [staffLoading, setStaffLoading] = useState(false);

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

            // Fetch Staff
            fetch(`/api/admin/staff?t=${Date.now()}`)
              .then(r => r.json())
              .then(staffData => {
                if (staffData.success) {
                  setStaffList(staffData.staff);
                }
              });
          }
        }
      })
      .catch(console.error);
  }, []);

  // Clear toasts after 4 seconds
  useEffect(() => {
    if (settingsSuccess || settingsError || error) {
      const timer = setTimeout(() => {
        setSettingsSuccess('');
        setSettingsError('');
        setError('');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [settingsSuccess, settingsError, error]);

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
    if (!paymentVerified && !isComplimentary) {
      setError('Please verify payment or mark as complimentary');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Step 1: Send OTP to verify email
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, cinemaName: settings.name }),
      });
      const data = await res.json();
      
      if (res.ok) {
        setOtpSent(true);
        setSettingsSuccess(`OTP sent to ${formData.email}`);
      } else {
        setError(data.error || 'Failed to send OTP');
      }
    } catch (err) {
      setError('An error occurred while sending OTP');
    }
    setLoading(false);
  };

  const handleVerifyAndGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      setError('Please enter the OTP');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Step 2: Verify OTP
      const verifyRes = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp }),
      });
      const verifyData = await verifyRes.json();

      if (!verifyRes.ok) {
        setError(verifyData.error || 'Invalid OTP');
        setLoading(false);
        return;
      }

      // Step 3: Create Pass
      let finalPhone = formData.phone.trim();
      if (finalPhone && !finalPhone.startsWith('+')) {
        finalPhone = finalPhone.replace(/^0+/, '');
        if (finalPhone.length === 12 && finalPhone.startsWith('91')) {
          finalPhone = '+' + finalPhone;
        } else {
          finalPhone = '+91' + finalPhone;
        }
      }

      const res = await fetch('/api/pass/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...formData, 
          phone: finalPhone, 
          isCashier: true, 
          pricePaid: isComplimentary ? 0 : settings.price,
          customLimit: isComplimentary ? customLimit : undefined 
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setPassData(data);
        setOtpSent(false); // Reset
        setOtp('');
        if (data.emailSent === false) {
          setError(`Pass generated, but email failed: ${data.emailError || 'Unknown Error'}`);
        }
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

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaff.username || !newStaff.password) {
      setError('Username and password are required');
      return;
    }
    setStaffLoading(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newStaff, cinemaId, role: 'CASHIER' })
      });
      const data = await res.json();
      if (res.ok) {
        setStaffList([data.user, ...staffList]);
        setNewStaff({ username: '', password: '' });
        setSettingsSuccess('Cashier created successfully!');
      } else {
        setError(data.error || 'Failed to add cashier');
      }
    } catch (err) {
      setError('Connection error');
    }
    setStaffLoading(false);
  };

  const handleDeleteStaff = async (id: string) => {
    if (!confirm('Are you sure you want to delete this staff member?')) return;
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        setStaffList(staffList.filter(s => s.id !== id));
        setSettingsSuccess('Cashier deleted.');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to delete staff');
      }
    } catch (err) {
      setError('Connection error');
    }
  };

  return (
    <div className="container cashier-style-1">
      <style dangerouslySetInnerHTML={{__html: `
        .ux-input:focus { border-color: #fbbf24 !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; outline: none; }
        @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}} />
      <div className="flex-center cashier-style-2">
        <h1 className="portal-header cashier-style-3">{userRole === 'OWNER' ? '👑 Owner Portal' : '🧑‍💼 Cashier Portal'}</h1>
        <div className="flex-center cashier-style-4">
          {userRole === 'OWNER' && (
            <button className="portal-btn portal-btn-primary cashier-style-5" onClick={() => setShowCashierTools(!showCashierTools)}>
              {showCashierTools ? 'Hide Cashier Mode' : '🧑‍💼 Open Cashier Mode'}
            </button>
          )}
          {(userRole === 'CASHIER' || showCashierTools) && (
            <button className="portal-btn portal-btn-primary cashier-style-6" onClick={() => setShowScanner(!showScanner)}>
              {showScanner ? 'Close Scanner' : '📷 Scan VIP Card'}
            </button>
          )}
          {(userRole === 'ADMIN' || userRole === 'OWNER') && (
            <button className="portal-btn portal-btn-secondary cashier-style-7" onClick={() => window.location.href = '/admin'}>
              ⚙️ Admin Dashboard
            </button>
          )}
          <button className="portal-btn portal-btn-secondary cashier-style-8" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>


      {userRole === 'OWNER' && stats && (
        <div className="portal-card animate-fade-in mb-4">
          <h3 className="mb-3 cashier-style-9">Detailed Analytics</h3>
          <div className="cashier-style-10">
            <div className="portal-stat">
              <div className="portal-stat-value">{stats.stats.totalCards}</div>
              <div className="portal-stat-label">Total Active Cards</div>
            </div>
            <div className="portal-stat">
              <div className="portal-stat-value">{stats.stats.totalUses}</div>
              <div className="portal-stat-label">Total Scans / Uses</div>
            </div>
            <div className="portal-stat">
              <div className="portal-stat-value cashier-style-11">
                {settings.currency === 'INR' ? '₹' : '$'}{stats.stats.totalRevenue.toLocaleString()}
              </div>
              <div className="portal-stat-label">Total Revenue</div>
            </div>
            <div className="portal-stat">
              <div className="portal-stat-value cashier-style-12">
                {(stats.stats.totalCards * 4) - stats.stats.totalUses}
              </div>
              <div className="portal-stat-label">Remaining Passes</div>
            </div>
          </div>
        </div>
      )}

      {/* PENDING PASSES SECTION */}
      {userRole === 'OWNER' && pendingPasses.length > 0 && (
        <div className="portal-card animate-fade-in mb-4 cashier-style-13">
          <h3 className="flex-center mb-3 cashier-style-14">
            ⚠️ Pending Online Approvals
          </h3>
          <div className="cashier-style-15">
            <table className="cashier-style-16">
              <thead>
                <tr className="cashier-style-17">
                  <th className="cashier-style-18">Customer Details</th>
                  <th className="cashier-style-19">Amount Due</th>
                  <th className="cashier-style-20">Requested On</th>
                  <th className="cashier-style-21">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingPasses.map((pass: any) => (
                  <tr key={pass.id} className="cashier-style-22">
                    <td className="cashier-style-23">
                      <div className="cashier-style-24">{pass.name}</div>
                      <div className="cashier-style-25">{pass.phone}</div>
                    </td>
                    <td className="cashier-style-26">
                      {settings.currency === 'INR' ? '₹' : '$'}{pass.pricePaid}
                    </td>
                    <td className="cashier-style-27">
                      {new Date(pass.createdAt).toLocaleString()}
                    </td>
                    <td className="cashier-style-28">
                      <button 
                        onClick={() => handleApprove(pass.id)} 
                        disabled={approving === pass.id}
                        className="portal-btn portal-btn-success cashier-style-29"
                      >
                        {approving === pass.id ? 'Approving...' : 'Verify & Approve'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {userRole === 'OWNER' && stats && stats.recentPasses && (
        <div className="portal-card animate-fade-in mb-4">
          <h3 className="mb-3 cashier-style-30">VIP Pass Holders</h3>
          <div className="cashier-style-31">
            <table className="cashier-style-32">
              <thead>
                <tr className="cashier-style-33">
                  <th className="cashier-style-34">Name</th>
                  <th className="cashier-style-35">Phone</th>
                  <th className="cashier-style-36">Uses Left</th>
                  <th className="cashier-style-37">Purchase Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentPasses.map((pass: any) => (
                  <tr key={pass.id} className="cashier-style-38">
                    <td className="cashier-style-39">{pass.name}</td>
                    <td className="cashier-style-40">{pass.phone}</td>
                    <td className="cashier-style-41">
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
                    <td className="cashier-style-42">
                      {new Date(pass.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {stats.recentPasses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="cashier-style-43">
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
        <div className="portal-card animate-fade-in cashier-style-44">
          <h2 className="cashier-style-45">My Cinema Settings</h2>
          <p className="cashier-style-46">Customize your specific cinema&apos;s details and pass price.</p>

          <form onSubmit={handleSaveSettings}>
            <div className="input-group">
              <label>Custom Pass Price</label>
              <div className="cashier-style-47">
                <select 
                  value={settings.currency} 
                  onChange={(e) => setSettings({...settings, currency: e.target.value})} className="cashier-style-48"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
                <input 
                  type="number" 
                  step="0.01"
                  value={settings.price} 
                  onChange={(e) => setSettings({...settings, price: parseFloat(e.target.value)})} className="cashier-style-113"
                />
              </div>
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

            <button type="submit" className="portal-btn portal-btn-success cashier-style-49">
              {settingsSuccess && !settingsError ? 'Saved successfully!' : 'Save Settings'}
            </button>
          </form>
        </div>
      )}

      {(userRole === 'CASHIER' || showCashierTools) && (
        <div style={{ borderTop: userRole === 'OWNER' ? '1px solid rgba(255,255,255,0.1)' : 'none', paddingTop: userRole === 'OWNER' ? '2rem' : '0' }}>
          {userRole === 'OWNER' && <h2 className="cashier-style-50">Cashier Tools (Manual Generation)</h2>}
          {showScanner ? (
            <div className="portal-card animate-fade-in cashier-style-51">
              <h2 className="cashier-style-52">Scan VIP Pass</h2>
              <p className="cashier-style-53">Point your camera at the customer&apos;s QR Code.</p>
              <Scanner />
            </div>
          ) : !passData ? (
            <div className="responsive-grid">
              {/* Form Side */}
              <div className="portal-card animate-fade-in">
                <h2 className="cashier-style-54">Customer Details</h2>
                <form onSubmit={handleGenerate}>
                  <div className="input-group">
                    <label>Full Name</label>
                    <input className="ux-input" style={{  }} type="text" name="name" value={formData.name} onChange={handleChange} />
                  </div>
                  <div className="input-group">
                    <label>Date of Birth</label>
                    <input className="ux-input" style={{  }} type="date" name="dob" value={formData.dob} onChange={handleChange} />
                  </div>
                  <div className="input-group">
                    <label>Phone Number</label>
                    <input className="ux-input" style={{  }} type="tel" name="phone" value={formData.phone} onChange={handleChange} />
                  </div>
                  <div className="input-group">
                    <label>Email Address</label>
                    <input className="ux-input" style={{  }} type="email" name="email" value={formData.email} onChange={handleChange} />
                  </div>
                </form>
              </div>

              {/* Payment Side */}
              <div className="portal-card animate-fade-in cashier-style-55">
                <h2 className="cashier-style-56">Manual Generation</h2>
                <p className="cashier-style-57">
                  Verify Soundbox payment, OR mark as Complimentary.
                </p>
                
                <div className="cashier-style-58">
                  <div 
                    style={{ background: paymentVerified ? 'rgba(16, 185, 129, 0.1)' : 'var(--background)', border: `1px solid ${paymentVerified ? 'var(--success)' : 'var(--border)'}`, padding: '1rem', borderRadius: '12px', textAlign: 'center', cursor: 'pointer', opacity: isComplimentary ? 0.5 : 1 }} 
                    onClick={() => { 
                      if (!paymentVerified) {
                        setPaymentVerified(true);
                        setIsComplimentary(false);
                      } else {
                        setPaymentVerified(false);
                      }
                    }}
                  >
                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: paymentVerified ? 'var(--success)' : 'var(--foreground)' }}>
                      {paymentVerified ? '✓ Payment Verified' : '💵 Verify Soundbox Payment'}
                    </div>
                  </div>

                  <div 
                    style={{ background: isComplimentary ? 'rgba(59, 130, 246, 0.1)' : 'var(--background)', border: `1px solid ${isComplimentary ? '#3b82f6' : 'var(--border)'}`, padding: '1rem', borderRadius: '12px', textAlign: 'center', cursor: 'pointer', opacity: paymentVerified ? 0.5 : 1 }} 
                    onClick={() => { 
                      if (!isComplimentary) {
                        setIsComplimentary(true);
                        setPaymentVerified(false);
                      } else {
                        setIsComplimentary(false);
                      }
                    }}
                  >
                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: isComplimentary ? '#3b82f6' : 'var(--foreground)' }}>
                      {isComplimentary ? '✓ Complimentary Pass' : '🎁 Mark as Complimentary'}
                    </div>
                  </div>
                  
                  {isComplimentary && (
                    <div className="cashier-style-59">
                      <label className="cashier-style-60">How many movies is this valid for?</label>
                      <input 
                         type="number" 
                         min="1" 
                         max="30" 
                         value={customLimit} 
                         onChange={(e) => setCustomLimit(parseInt(e.target.value) || 1)} 
                         className="ux-input cashier-style-114" 
                      />
                    </div>
                  )}
                </div>

                {!otpSent ? (
                  <button className="portal-btn portal-btn-success cashier-style-61" onClick={handleGenerate} disabled={loading}>
                    {loading ? 'Sending OTP...' : 'Generate Pass (Send OTP)'}
                  </button>
                ) : (
                  <div className="cashier-style-62">
                    <h3 className="cashier-style-63">Verify Customer Email</h3>
                    <p className="cashier-style-64">Ask the customer for the 6-digit code sent to <strong>{formData.email}</strong></p>
                    <input 
                      type="text" 
                      placeholder="Enter 6-Digit OTP" 
                      value={otp} 
                      onChange={(e) => setOtp(e.target.value)} 
                      maxLength={6} className="cashier-style-115"
                    />
                    <button 
                      type="button" 
                      onClick={handleGenerate} 
                      disabled={loading} className="cashier-style-65"
                    >
                      {loading ? 'Sending...' : 'Didn\'t receive it? Resend Code'}
                    </button>
                    <div className="cashier-style-66">
                      <button className="portal-btn portal-btn-secondary cashier-style-67" onClick={() => { setOtpSent(false); setOtp(''); }} disabled={loading}>
                        Cancel
                      </button>
                      <button className="portal-btn portal-btn-success cashier-style-68" onClick={handleVerifyAndGenerate} disabled={loading}>
                        {loading ? 'Verifying...' : 'Verify & Create Pass'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="portal-card animate-fade-in cashier-style-69">
              <h2 className="cashier-style-70">Pass Generated Successfully</h2>
              <p className="cashier-style-71">The digital card has been sent to {passData.pass.name}.</p>
              
              <div className="cashier-style-72">
                {/* Premium Gold Glow Accent */}
                <div className="cashier-style-73"></div>

                <div className="cashier-style-74">
                  
                  {/* TOP ROW: Name (Left) and Branding (Right) */}
                  <div className="cashier-style-75">
                    
                    {/* Embossed Name (Top Left) */}
                    <div className="cashier-style-76">
                      <span className="cashier-style-77">
                        Pass Holder
                      </span>
                      <span className="cashier-style-78">
                        {passData.pass.name}
                      </span>
                    </div>
                    
                    {/* Prominent Fusion Cinemas Branding (Top Right) */}
                    <div className="cashier-style-79">
                        <div className="cashier-style-80">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/fusion-logo-transparent.png" alt="Logo" className="cashier-style-116" />
                        </div>
                    </div>

                  </div>

                  {/* BOTTOM ROW: QR Code (Left) and Allowance (Right) */}
                  <div className="cashier-style-81">
                    
                    {/* Bigger Sleek QR Code (Bottom Left) */}
                    <div className="cashier-style-82">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={passData.pass.qrCodeUrl} alt="QR Code" className="cashier-style-117" />
                    </div>

                    {/* Exclusive VIP PASS Text (Bottom Middle) */}
                    <div className="cashier-style-83">
                      <h3 className="cashier-style-84">
                        Exclusive VIP PASS
                      </h3>
                    </div>

                    {/* Sleek Allowance Indicator (Bottom Right) */}
                    <div className="cashier-style-85">
                      <span className="cashier-style-86">
                        Allowance
                      </span>
                      <div className="cashier-style-87">
                        <span className="cashier-style-88">
                          {passData.pass.totalLimit}
                        </span>
                        <span className="cashier-style-89">
                          MOVIES<br/><span className="cashier-style-90">PER MONTH</span>
                        </span>
                      </div>
                    </div>

                  </div>

                </div>
              </div>

              <div className="cashier-style-91">
                <button className="portal-btn portal-btn-secondary" onClick={() => { setPassData(null); setFormData({name:'', dob:'', phone:'', email:''}); setPaymentVerified(false); setIsComplimentary(false); }}>
                  Create Next Pass
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {userRole === 'OWNER' && (
        <div className="portal-card animate-fade-in cashier-style-92">
          <h2 className="cashier-style-93">Staff Directory</h2>
          <p className="cashier-style-94">Create and manage Cashier logins for your cinema.</p>
          
          <form onSubmit={handleAddStaff} className="cashier-style-95">
            <div className="input-group cashier-style-96">
              <label>Cashier Username</label>
              <input type="text" className="ux-input cashier-style-118" required value={newStaff.username} onChange={(e) => setNewStaff({...newStaff, username: e.target.value})} placeholder="cashier_name" />
            </div>
            <div className="input-group cashier-style-97">
              <label>Password</label>
              <input type="password" className="ux-input cashier-style-119" required value={newStaff.password} onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} placeholder="••••••••" />
            </div>
            <button type="submit" className="portal-btn portal-btn-success cashier-style-98" disabled={staffLoading}>
              {staffLoading ? 'Adding...' : 'Create Cashier Account'}
            </button>
          </form>

          {staffList.length > 0 ? (
            <div className="cashier-style-99">
              <table className="cashier-style-100">
                <thead>
                  <tr className="cashier-style-101">
                    <th className="cashier-style-102">Username</th>
                    <th className="cashier-style-103">Role</th>
                    <th className="cashier-style-104">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((staff: any) => (
                    <tr key={staff.id} className="cashier-style-105">
                      <td className="cashier-style-106">{staff.username}</td>
                      <td className="cashier-style-107">
                        <span className="cashier-style-108">{staff.role}</span>
                      </td>
                      <td className="cashier-style-109">
                        <button className="portal-btn portal-btn-danger cashier-style-110" onClick={() => handleDeleteStaff(staff.id)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
             <div className="cashier-style-111">
               No cashiers created yet.
             </div>
          )}
        </div>
      )}

      {/* Floating Toast Notifications */}
      {(settingsSuccess || settingsError || error) && (
        <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9999, padding: '1rem 1.5rem', borderRadius: '12px', background: (settingsSuccess) ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)', color: '#fff', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', gap: '0.75rem', animation: 'slideInRight 0.3s ease-out' }}>
          {settingsSuccess ? '✅' : '❌'} <span className="cashier-style-112">{settingsSuccess || settingsError || error}</span>
        </div>
      )}
    </div>
  );
}
