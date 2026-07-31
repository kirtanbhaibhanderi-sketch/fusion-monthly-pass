'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { downloadExcelCsv, generatePdfReport } from '@/lib/reports';

const Scanner = dynamic(() => import('./Scanner'), { ssr: false });

export default function CashierPage() {
  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    phone: '',
    email: '',
  });

  const [paymentMethodType, setPaymentMethodType] = useState<'UPI_SOUNDBOX' | 'CASH' | 'COMPLIMENTARY'>('UPI_SOUNDBOX');
  const paymentVerified = paymentMethodType === 'UPI_SOUNDBOX' || paymentMethodType === 'CASH';
  const isComplimentary = paymentMethodType === 'COMPLIMENTARY';
  const [customLimit, setCustomLimit] = useState(4);
  const [passData, setPassData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [manualPassId, setManualPassId] = useState('');
  const [verifyingManual, setVerifyingManual] = useState(false);
  const [showCashierTools, setShowCashierTools] = useState(false);
  const [userRole, setUserRole] = useState('CASHIER');
  const [cinemaId, setCinemaId] = useState('');
  const [auditData, setAuditData] = useState<any>(null);
  const [showDetailedAudit, setShowDetailedAudit] = useState(false);
  const [portalTab, setPortalTab] = useState<'TOOLS' | 'AUDIT' | 'STAFF' | 'BRANDING'>('TOOLS');
  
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
          // Auto-open cashier tools for ADMIN so they see scanner/generator immediately
          if (data.role === 'ADMIN') setShowCashierTools(true);
          // Fetch Cinema Settings for all logged in roles (Cashier, Owner, Admin)
          if (data.cinemaId) {
            fetch(`/api/cinema/${data.cinemaId}/settings?t=${Date.now()}`)
              .then(r => r.json())
              .then(sData => {
                if (sData.success) {
                  setSettings({
                    name: sData.cinema.name || 'Fusion Cinemas',
                    price: sData.cinema.price !== undefined && sData.cinema.price !== null ? sData.cinema.price : 449,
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
          }

          if ((data.role === 'OWNER' && data.cinemaId) || data.role === 'ADMIN') {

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

          // Fetch Today's Daily Audit for all roles
          fetch(`/api/admin/audit?t=${Date.now()}`)
            .then(r => r.json())
            .then(aData => {
              if (aData.success) {
                setAuditData(aData);
              }
            });
        }
      })
      .catch(console.error);
  }, []);

  // Refresh Audit
  const refreshAudit = () => {
    fetch(`/api/admin/audit?t=${Date.now()}`)
      .then(r => r.json())
      .then(aData => {
        if (aData.success) setAuditData(aData);
      });
  };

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
        body: JSON.stringify({ email: formData.email, phone: formData.phone, cinemaName: settings.name, checkExisting: true }),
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
          paymentMethod: paymentMethodType,
          pricePaid: isComplimentary ? 0 : settings.price,
          customLimit: isComplimentary ? customLimit : undefined 
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setPassData(data);
        setOtpSent(false); // Reset
        setOtp('');
        refreshAudit();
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
        if (data.cinema) {
          setSettings(prev => ({
            ...prev,
            name: data.cinema.name || prev.name,
            price: data.cinema.price !== null && data.cinema.price !== undefined ? data.cinema.price : prev.price,
            currency: data.cinema.currency || prev.currency,
            customBannerUrl: data.cinema.customBannerUrl || '',
            customLogoUrl: data.cinema.customLogoUrl || '',
          }));
        }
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
    <div className="container" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .ux-input:focus { border-color: #fbbf24 !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; outline: none; }
        @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}} />
      <div className="flex-center" style={{ justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h1 className="portal-header" style={{ marginBottom: '0' }}>{userRole === 'OWNER' ? '👑 Owner Portal' : '🧑‍💼 Cashier Portal'}</h1>
        <div className="flex-center" style={{ gap: '1rem' }}>
          {(userRole === 'OWNER' || userRole === 'ADMIN') && (
            <button className="portal-btn portal-btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => setShowCashierTools(!showCashierTools)}>
              {showCashierTools ? 'Hide Cashier Mode' : '🧑‍💼 Open Cashier Mode'}
            </button>
          )}
          {(userRole === 'CASHIER' || showCashierTools) && (
            <button className="portal-btn portal-btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => setShowScanner(!showScanner)}>
              {showScanner ? 'Close Scanner' : '📷 Scan VIP Card'}
            </button>
          )}
          <button 
            className="portal-btn portal-btn-secondary" 
            style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }} 
            onClick={() => {
              if (!auditData || !auditData.passes || auditData.passes.length === 0) {
                alert('No audit data available for today to generate PDF report.');
                return;
              }
              const headers = ['Time', 'Customer Name', 'Phone', 'Issued By', 'Payment Method', 'Amount'];
              const rows = auditData.passes.map((p: any) => [
                new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                p.name,
                p.phone,
                p.cashier?.username || 'Self / System',
                p.paymentMethod || 'UPI_SOUNDBOX',
                `₹${p.pricePaid}`
              ]);
              generatePdfReport({
                title: "Daily Shift Audit & Cashier Ledger",
                subtitle: `Shift Date: ${auditData.audit.date}`,
                dateStr: auditData.audit.date,
                cinemaName: settings.name || 'Fusion Cinemas',
                summaryCards: [
                  { label: "🔊 UPI / Soundbox", value: `₹${auditData.audit.upiTotal.toLocaleString()}`, subtext: `${auditData.audit.upiCount} Pass(es)`, color: "#10b981" },
                  { label: "💵 Cash Received", value: `₹${auditData.audit.cashTotal.toLocaleString()}`, subtext: `${auditData.audit.cashCount} Pass(es)`, color: "#d97706" },
                  { label: "🎁 Free Complimentary", value: auditData.audit.compCount, subtext: "Complimentary Passes", color: "#2563eb" },
                  { label: "💰 Grand Collection", value: `₹${auditData.audit.grandTotal.toLocaleString()}`, subtext: `${auditData.audit.grandCount} Total Issues`, color: "#7c3aed" },
                ],
                headers,
                rows
              });
            }}
          >
            📄 PDF Report
          </button>
          {userRole === 'ADMIN' && (
            <button className="portal-btn portal-btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => window.location.href = '/admin'}>
              ⚙️ Admin Dashboard
            </button>
          )}
          <button className="portal-btn portal-btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>


      {/* TOP TAB NAVIGATION BAR */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.75rem', overflowX: 'auto' }}>
        <button 
          onClick={() => setPortalTab('TOOLS')}
          style={{
            padding: '0.75rem 1.25rem',
            borderRadius: '12px',
            background: portalTab === 'TOOLS' ? 'rgba(251, 191, 36, 0.15)' : 'transparent',
            color: portalTab === 'TOOLS' ? '#fbbf24' : '#94a3b8',
            border: portalTab === 'TOOLS' ? '1px solid rgba(251, 191, 36, 0.4)' : '1px solid transparent',
            fontWeight: 'bold',
            fontSize: '0.95rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s'
          }}
        >
          🎫 Pass Issue & Scanner
        </button>

        <button 
          onClick={() => setPortalTab('AUDIT')}
          style={{
            padding: '0.75rem 1.25rem',
            borderRadius: '12px',
            background: portalTab === 'AUDIT' ? 'rgba(251, 191, 36, 0.15)' : 'transparent',
            color: portalTab === 'AUDIT' ? '#fbbf24' : '#94a3b8',
            border: portalTab === 'AUDIT' ? '1px solid rgba(251, 191, 36, 0.4)' : '1px solid transparent',
            fontWeight: 'bold',
            fontSize: '0.95rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s'
          }}
        >
          📊 Daily Shift Audit & Ledger
        </button>

        {(userRole === 'OWNER' || userRole === 'ADMIN') && (
          <>
            <button 
              onClick={() => setPortalTab('STAFF')}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '12px',
                background: portalTab === 'STAFF' ? 'rgba(251, 191, 36, 0.15)' : 'transparent',
                color: portalTab === 'STAFF' ? '#fbbf24' : '#94a3b8',
                border: portalTab === 'STAFF' ? '1px solid rgba(251, 191, 36, 0.4)' : '1px solid transparent',
                fontWeight: 'bold',
                fontSize: '0.95rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s'
              }}
            >
              👥 Staff Directory
            </button>

            <button 
              onClick={() => setPortalTab('BRANDING')}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '12px',
                background: portalTab === 'BRANDING' ? 'rgba(251, 191, 36, 0.15)' : 'transparent',
                color: portalTab === 'BRANDING' ? '#fbbf24' : '#94a3b8',
                border: portalTab === 'BRANDING' ? '1px solid rgba(251, 191, 36, 0.4)' : '1px solid transparent',
                fontWeight: 'bold',
                fontSize: '0.95rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s'
              }}
            >
              🎨 Cinema Branding & Theme
            </button>
          </>
        )}
      </div>

      {(userRole === 'OWNER' || userRole === 'ADMIN') && stats && portalTab === 'TOOLS' && (
        <div className="portal-card animate-fade-in mb-4">
          <h3 className="mb-3" style={{ fontSize: '1.25rem', fontWeight: '600', color: '#e5e7eb' }}>Detailed Analytics</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem', marginBottom: '1rem' }}>
            <div className="portal-stat">
              <div className="portal-stat-value">{stats.stats.totalCards}</div>
              <div className="portal-stat-label">Total Active Cards</div>
            </div>
            <div className="portal-stat">
              <div className="portal-stat-value">{stats.stats.totalUses}</div>
              <div className="portal-stat-label">Total Scans / Uses</div>
            </div>
            <div className="portal-stat">
              <div className="portal-stat-value" style={{ color: 'var(--success)' }}>
                {settings.currency === 'INR' ? '₹' : '$'}{stats.stats.totalRevenue.toLocaleString()}
              </div>
              <div className="portal-stat-label">Total Revenue</div>
            </div>
            <div className="portal-stat">
              <div className="portal-stat-value" style={{ color: '#fbbf24' }}>
                {(stats.stats.totalCards * 4) - stats.stats.totalUses}
              </div>
              <div className="portal-stat-label">Remaining Passes</div>
            </div>
          </div>
        </div>
      )}

      {/* TODAY'S END-OF-DAY AUDIT & CASHIER LEDGER (DEDICATED TAB) */}
      {portalTab === 'AUDIT' && auditData && auditData.audit && (
        <div className="portal-card animate-fade-in mb-4" style={{ border: '1px solid rgba(251, 191, 36, 0.2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#fbbf24', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                📊 Today&apos;s End-of-Day Audit & Cashier Ledger
              </h3>
              <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.2rem' }}>
                📅 Date: {auditData.audit.date} | Shift Total: ₹{auditData.audit.grandTotal.toLocaleString()} ({auditData.audit.grandCount} Issues)
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button 
                onClick={() => setShowDetailedAudit(!showDetailedAudit)} 
                className="portal-btn portal-btn-secondary" 
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
              >
                {showDetailedAudit ? 'Hide Details' : '📋 Detailed Shift Breakdown'}
              </button>
              
              <button 
                onClick={() => {
                  if (!auditData || !auditData.passes || auditData.passes.length === 0) {
                    alert('No data available for today to export.');
                    return;
                  }
                  const headers = ['Time', 'Customer Name', 'Phone', 'Email', 'Cashier', 'Payment Method', 'Amount Paid (₹)'];
                  const rows = auditData.passes.map((p: any) => [
                    new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                    p.name,
                    p.phone,
                    p.email,
                    p.cashier?.username || 'Self / System',
                    p.paymentMethod || 'UPI_SOUNDBOX',
                    p.pricePaid
                  ]);
                  downloadExcelCsv(`Daily_Shift_Audit_${auditData.audit.date.replace(/\//g, '-')}`, headers, rows);
                }} 
                className="portal-btn portal-btn-primary" 
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
              >
                📊 Export Excel / CSV
              </button>

              <button 
                onClick={() => {
                  if (!auditData || !auditData.passes || auditData.passes.length === 0) {
                    alert('No data available for today to generate PDF.');
                    return;
                  }
                  const headers = ['Time', 'Customer Name', 'Phone', 'Issued By', 'Payment Method', 'Amount'];
                  const rows = auditData.passes.map((p: any) => [
                    new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                    p.name,
                    p.phone,
                    p.cashier?.username || 'Self / System',
                    p.paymentMethod || 'UPI_SOUNDBOX',
                    `₹${p.pricePaid}`
                  ]);
                  generatePdfReport({
                    title: "Daily Shift Audit & Cashier Ledger",
                    subtitle: `Shift Date: ${auditData.audit.date}`,
                    dateStr: auditData.audit.date,
                    cinemaName: settings.name || 'Fusion Cinemas',
                    summaryCards: [
                      { label: "🔊 UPI / Soundbox", value: `₹${auditData.audit.upiTotal.toLocaleString()}`, subtext: `${auditData.audit.upiCount} Pass(es)`, color: "#10b981" },
                      { label: "💵 Cash Received", value: `₹${auditData.audit.cashTotal.toLocaleString()}`, subtext: `${auditData.audit.cashCount} Pass(es)`, color: "#d97706" },
                      { label: "💳 Razorpay Online", value: `₹${(auditData.audit.onlineTotal || 0).toLocaleString()}`, subtext: `${auditData.audit.onlineCount || 0} Pass(es)`, color: "#a855f7" },
                      { label: "🎁 Free Complimentary", value: auditData.audit.compCount, subtext: "Complimentary Passes", color: "#2563eb" },
                      { label: "💰 Grand Collection", value: `₹${auditData.audit.grandTotal.toLocaleString()}`, subtext: `${auditData.audit.grandCount} Total Issues`, color: "#ec4899" },
                    ],
                    headers,
                    rows
                  });
                }} 
                className="portal-btn portal-btn-secondary" 
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }}
              >
                📄 Export PDF Report
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: showDetailedAudit ? '1.5rem' : '0' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1rem', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 'bold' }}>🔊 UPI SOUNDBOX</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{auditData.audit.upiTotal.toLocaleString()}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.upiCount} Pass(es)</div>
            </div>

            <div style={{ background: 'rgba(251, 191, 36, 0.1)', border: '1px solid rgba(251, 191, 36, 0.3)', padding: '1rem', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 'bold' }}>💵 CASH RECEIVED</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{auditData.audit.cashTotal.toLocaleString()}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.cashCount} Pass(es)</div>
            </div>

            <div style={{ background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '1rem', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.75rem', color: '#c084fc', fontWeight: 'bold' }}>💳 RAZORPAY ONLINE</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{(auditData.audit.onlineTotal || 0).toLocaleString()}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.onlineCount || 0} Pass(es)</div>
            </div>

            <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '1rem', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.75rem', color: '#60a5fa', fontWeight: 'bold' }}>🎁 COMPLIMENTARY</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>{auditData.audit.compCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>Issued Free</div>
            </div>

            <div style={{ background: 'rgba(236, 72, 153, 0.1)', border: '1px solid rgba(236, 72, 153, 0.3)', padding: '1rem', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.75rem', color: '#f472b6', fontWeight: 'bold' }}>💰 TOTAL COLLECTED</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{auditData.audit.grandTotal.toLocaleString()}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.grandCount} Total Issue(s)</div>
            </div>
          </div>

          {/* COLLAPSIBLE DETAILED SHIFT AUDIT TABLE */}
          {showDetailedAudit && (
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem', marginTop: '1rem' }}>
              <h4 style={{ color: '#f8fafc', fontSize: '1rem', marginBottom: '1rem', fontWeight: '600' }}>Itemized Shift Transactions ({auditData.audit.date})</h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      <th style={{ padding: '0.75rem', color: '#9ca3af' }}>Time</th>
                      <th style={{ padding: '0.75rem', color: '#9ca3af' }}>Customer</th>
                      <th style={{ padding: '0.75rem', color: '#9ca3af' }}>Phone</th>
                      <th style={{ padding: '0.75rem', color: '#9ca3af' }}>Issued By</th>
                      <th style={{ padding: '0.75rem', color: '#9ca3af' }}>Payment Method</th>
                      <th style={{ padding: '0.75rem', color: '#9ca3af', textAlign: 'right' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(!auditData.passes || auditData.passes.length === 0) ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>
                          No transactions recorded today yet.
                        </td>
                      </tr>
                    ) : (
                      auditData.passes.map((p: any) => {
                        const method = (p.paymentMethod || '').toUpperCase();
                        let badge = <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '2px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>🔊 Soundbox</span>;
                        if (method === 'CASH') {
                          badge = <span style={{ background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', padding: '2px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>💵 Cash</span>;
                        } else if (method === 'COMPLIMENTARY' || p.pricePaid === 0) {
                          badge = <span style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', padding: '2px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>🎁 Free</span>;
                        } else if (method.includes('ONLINE') || method.includes('RAZORPAY')) {
                          badge = <span style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', padding: '2px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>💳 Online</span>;
                        }

                        return (
                          <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <td style={{ padding: '0.75rem', color: '#9ca3af', fontSize: '0.8rem' }}>
                              {new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td style={{ padding: '0.75rem', fontWeight: '600', color: '#f8fafc' }}>{p.name}</td>
                            <td style={{ padding: '0.75rem', color: '#9ca3af', fontSize: '0.85rem' }}>{p.phone}</td>
                            <td style={{ padding: '0.75rem', color: '#cbd5e1', fontSize: '0.85rem' }}>👤 {p.cashier?.username || 'Self / Admin'}</td>
                            <td style={{ padding: '0.75rem' }}>{badge}</td>
                            <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: 'bold', color: p.pricePaid > 0 ? '#10b981' : '#9ca3af' }}>
                              {settings.currency === 'INR' ? '₹' : '$'}{p.pricePaid}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PENDING PASSES SECTION */}
      {(userRole === 'OWNER' || userRole === 'ADMIN') && pendingPasses.length > 0 && (
        <div className="portal-card animate-fade-in mb-4" style={{ border: '1px solid rgba(251, 191, 36, 0.3)', boxShadow: '0 0 20px rgba(251, 191, 36, 0.1)' }}>
          <h3 className="flex-center mb-3" style={{ fontSize: '1.25rem', fontWeight: '600', color: '#fbbf24', justifyContent: 'flex-start', gap: '0.5rem' }}>
            ⚠️ Pending Online Approvals
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '1rem', color: '#9ca3af' }}>Customer Details</th>
                  <th style={{ padding: '1rem', color: '#9ca3af' }}>Amount Due</th>
                  <th style={{ padding: '1rem', color: '#9ca3af' }}>Requested On</th>
                  <th style={{ padding: '1rem', color: '#9ca3af', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingPasses.map((pass: any) => (
                  <tr key={pass.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: '600' }}>{pass.name}</div>
                      <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{pass.phone}</div>
                    </td>
                    <td style={{ padding: '1rem', fontWeight: 'bold', color: '#10b981' }}>
                      {settings.currency === 'INR' ? '₹' : '$'}{pass.pricePaid}
                    </td>
                    <td style={{ padding: '1rem', color: '#9ca3af' }}>
                      {new Date(pass.createdAt).toLocaleString()}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <button 
                        onClick={() => handleApprove(pass.id)} 
                        disabled={approving === pass.id}
                        className="portal-btn portal-btn-success"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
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

      {(userRole === 'OWNER' || userRole === 'ADMIN') && stats && stats.recentPasses && (
        <div className="portal-card animate-fade-in mb-4">
          <h3 className="mb-3" style={{ fontSize: '1.25rem', fontWeight: '600', color: '#e5e7eb' }}>VIP Pass Holders</h3>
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

      {(userRole === 'OWNER' || userRole === 'ADMIN') && portalTab === 'BRANDING' && (
        <div className="portal-card animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem' }}>My Cinema Branding & Theme</h2>
          <p style={{ color: '#9ca3af', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Customize your specific cinema&apos;s landing page and pass price.</p>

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

            <button type="submit" className="portal-btn portal-btn-success" style={{ width: '100%', marginTop: '1rem' }}>
              {settingsSuccess && !settingsError ? 'Saved successfully!' : 'Save Theme & Settings'}
            </button>
          </form>
        </div>
      )}

      {(userRole === 'CASHIER' || showCashierTools) && portalTab === 'TOOLS' && (
        <div style={{ borderTop: (userRole === 'OWNER' || userRole === 'ADMIN') ? '1px solid rgba(255,255,255,0.1)' : 'none', paddingTop: (userRole === 'OWNER' || userRole === 'ADMIN') ? '2rem' : '0' }}>
          {(userRole === 'OWNER' || userRole === 'ADMIN') && <h2 style={{ marginBottom: '1.5rem', color: '#9ca3af' }}>Cashier Tools (Manual Generation)</h2>}
          {showScanner ? (
            <div className="portal-card animate-fade-in" style={{ marginBottom: '2rem' }}>
              <h2 style={{ textAlign: 'center', marginBottom: '1rem' }}>Scan VIP Pass</h2>
              <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '2rem' }}>Point your camera at the customer&apos;s QR Code.</p>
              <Scanner />
              
              <div style={{ marginTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2rem' }}>
                <h3 style={{ textAlign: 'center', marginBottom: '1rem', fontSize: '1.1rem', color: '#e5e7eb' }}>Manual Entry Fallback</h3>
                <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '1.5rem', fontSize: '0.9rem' }}>If the QR code won&apos;t scan, manually enter the Pass ID here.</p>
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (manualPassId.trim().length > 5) {
                      setVerifyingManual(true);
                      window.location.href = `/scan?id=${manualPassId.trim()}`;
                    }
                  }} 
                  style={{ display: 'flex', gap: '1rem', maxWidth: '400px', margin: '0 auto' }}
                >
                  <input 
                    type="text" 
                    className="ux-input" 
                    placeholder="Enter Pass ID..." 
                    value={manualPassId}
                    onChange={(e) => setManualPassId(e.target.value)}
                    style={{ flex: 1, padding: '1rem', borderRadius: '12px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                  />
                  <button type="submit" disabled={verifyingManual || manualPassId.trim().length < 5} style={{ padding: '1rem 2rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', border: 'none', cursor: 'pointer', opacity: verifyingManual || manualPassId.trim().length < 5 ? 0.7 : 1 }}>
                    {verifyingManual ? 'Verifying...' : 'Verify'}
                  </button>
                </form>
              </div>
            </div>
          ) : !passData ? (
            <div className="responsive-grid">
              {/* Form Side */}
              <div className="portal-card animate-fade-in">
                <h2 style={{ marginBottom: '1.5rem' }}>Customer Details</h2>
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
              <div className="portal-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <h2 style={{ marginBottom: '1rem', textAlign: 'center' }}>Payment Verification</h2>
                <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                  Select the payment method used by the customer.
                </p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.5rem' }}>
                  {/* Option 1: Soundbox / UPI */}
                  <div 
                    style={{ 
                      background: paymentMethodType === 'UPI_SOUNDBOX' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.02)', 
                      border: `1.5px solid ${paymentMethodType === 'UPI_SOUNDBOX' ? 'var(--success)' : 'rgba(255,255,255,0.1)'}`, 
                      padding: '0.9rem 1rem', 
                      borderRadius: '12px', 
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }} 
                    onClick={() => setPaymentMethodType('UPI_SOUNDBOX')}
                  >
                    <div style={{ fontSize: '1rem', fontWeight: 'bold', color: paymentMethodType === 'UPI_SOUNDBOX' ? 'var(--success)' : '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>🔊 Verified by Soundbox (UPI)</span>
                      {paymentMethodType === 'UPI_SOUNDBOX' && <span>✓ Selected</span>}
                    </div>
                  </div>

                  {/* Option 2: Cash Payment */}
                  <div 
                    style={{ 
                      background: paymentMethodType === 'CASH' ? 'rgba(251, 191, 36, 0.15)' : 'rgba(255,255,255,0.02)', 
                      border: `1.5px solid ${paymentMethodType === 'CASH' ? '#fbbf24' : 'rgba(255,255,255,0.1)'}`, 
                      padding: '0.9rem 1rem', 
                      borderRadius: '12px', 
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }} 
                    onClick={() => setPaymentMethodType('CASH')}
                  >
                    <div style={{ fontSize: '1rem', fontWeight: 'bold', color: paymentMethodType === 'CASH' ? '#fbbf24' : '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>💵 Payment Received by Cash</span>
                      {paymentMethodType === 'CASH' && <span>✓ Selected</span>}
                    </div>
                  </div>

                  {/* Option 3: Complimentary */}
                  <div 
                    style={{ 
                      background: paymentMethodType === 'COMPLIMENTARY' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255,255,255,0.02)', 
                      border: `1.5px solid ${paymentMethodType === 'COMPLIMENTARY' ? '#3b82f6' : 'rgba(255,255,255,0.1)'}`, 
                      padding: '0.9rem 1rem', 
                      borderRadius: '12px', 
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }} 
                    onClick={() => setPaymentMethodType('COMPLIMENTARY')}
                  >
                    <div style={{ fontSize: '1rem', fontWeight: 'bold', color: paymentMethodType === 'COMPLIMENTARY' ? '#3b82f6' : '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>🎁 Mark as Complimentary Pass</span>
                      {paymentMethodType === 'COMPLIMENTARY' && <span>✓ Selected</span>}
                    </div>
                  </div>
                  
                  {paymentMethodType === 'COMPLIMENTARY' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px dashed rgba(255,255,255,0.2)' }}>
                      <label style={{ fontSize: '0.9rem', color: '#fbbf24', fontWeight: 'bold', textAlign: 'center' }}>How many movies is this valid for?</label>
                      <input 
                         type="number" 
                         min="1" 
                         max="30" 
                         value={customLimit} 
                         onChange={(e) => setCustomLimit(parseInt(e.target.value) || 1)} 
                         className="ux-input" 
                         style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', fontSize: '1.2rem', fontWeight: 'bold' }} 
                      />
                    </div>
                  )}
                </div>

                {!otpSent ? (
                  <button className="portal-btn portal-btn-success" style={{ width: '100%', marginTop: 'auto', padding: '1rem', fontSize: '1.1rem' }} onClick={handleGenerate} disabled={loading}>
                    {loading ? 'Sending OTP...' : 'Generate Pass (Send OTP)'}
                  </button>
                ) : (
                  <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', background: 'rgba(251, 191, 36, 0.1)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
                    <h3 style={{ color: '#fbbf24', textAlign: 'center', margin: 0 }}>Verify Customer Email</h3>
                    <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.85rem' }}>Ask the customer for the 6-digit code sent to <strong>{formData.email}</strong></p>
                    <input 
                      type="text" 
                      placeholder="Enter 6-Digit OTP" 
                      value={otp} 
                      onChange={(e) => setOtp(e.target.value)} 
                      maxLength={6}
                      style={{ padding: '1rem', textAlign: 'center', fontSize: '1.5rem', letterSpacing: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.5)', color: 'white' }}
                    />
                    <button 
                      type="button" 
                      onClick={handleGenerate} 
                      disabled={loading}
                      style={{ background: 'transparent', border: 'none', color: '#fbbf24', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline', marginTop: '-0.5rem', alignSelf: 'center' }}
                    >
                      {loading ? 'Sending...' : 'Didn\'t receive it? Resend Code'}
                    </button>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="portal-btn portal-btn-secondary" style={{ flex: 1, padding: '1rem' }} onClick={() => { setOtpSent(false); setOtp(''); }} disabled={loading}>
                        Cancel
                      </button>
                      <button className="portal-btn portal-btn-success" style={{ flex: 2, padding: '1rem', fontSize: '1.1rem' }} onClick={handleVerifyAndGenerate} disabled={loading}>
                        {loading ? 'Verifying...' : 'Verify & Create Pass'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="portal-card animate-fade-in" style={{ textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
              <h2 style={{ color: 'var(--success)', marginBottom: '1rem' }}>Pass Generated Successfully</h2>
              <p style={{ marginBottom: '2rem' }}>The digital card has been sent to {passData.pass.name}.</p>
              
              <div style={{
                position: 'relative',
                width: '100%',
                maxWidth: '400px',
                aspectRatio: '1.586 / 1', // standard credit card ratio
                margin: '2rem auto',
                background: 'linear-gradient(135deg, #0f172a 0%, #020617 100%)',
                borderRadius: '24px',
                boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(251, 191, 36, 0.4), inset 0 2px 20px rgba(255,255,255,0.05)',
                overflow: 'hidden',
                display: 'flex',
                color: 'white',
                fontFamily: "'Inter', sans-serif"
              }}>
                {/* Premium Gold Glow Accent */}
                <div style={{ position: 'absolute', top: '-30%', right: '-20%', width: '80%', height: '160%', background: 'radial-gradient(ellipse at right center, rgba(251, 191, 36, 0.12) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }}></div>

                <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', padding: '1.5rem' }}>
                  
                  {/* TOP ROW: Name (Left) and Branding (Right) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                    
                    {/* Embossed Name (Top Left) */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                      <span style={{ fontSize: '0.55rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                        Pass Holder
                      </span>
                      <span style={{ 
                        fontSize: '1.2rem', 
                        fontWeight: '800', 
                        letterSpacing: '2px', 
                        color: '#e5e7eb',
                        textTransform: 'uppercase',
                        textShadow: '1px 1px 2px rgba(0,0,0,0.8), -1px -1px 1px rgba(255,255,255,0.1)'
                      }}>
                        {passData.pass.name}
                      </span>
                    </div>
                    
                    {/* Prominent Fusion Cinemas Branding (Top Right) */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.3rem' }}>
                        {passData.pass.cinema?.customLogoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={passData.pass.cinema.customLogoUrl} alt="Logo" style={{ height: '70px', objectFit: 'contain' }} />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src="/fusion-logo-transparent.png" alt="Logo" style={{ height: '70px', objectFit: 'contain' }} />
                        )}
                      </div>
                    </div>

                  </div>

                  {/* BOTTOM ROW: QR Code (Left) and Allowance (Right) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', width: '100%' }}>
                    
                    {/* Bigger Sleek QR Code (Bottom Left) */}
                    <div style={{ 
                      background: '#ffffff', 
                      padding: '0.3rem', 
                      borderRadius: '8px', 
                      display: 'inline-block',
                      boxShadow: '0 10px 20px rgba(0,0,0,0.6), 0 0 0 1px rgba(251, 191, 36, 0.4)'
                    }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={passData.pass.qrCodeUrl} alt="QR Code" style={{ width: '90px', height: '90px', display: 'block' }} />
                    </div>

                    {/* Exclusive VIP PASS Text (Bottom Middle) */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '0 0.5rem', paddingBottom: '0.3rem' }}>
                      <h3 style={{ margin: 0, fontSize: '0.55rem', letterSpacing: '3px', fontWeight: '700', color: '#fbbf24', textTransform: 'uppercase', textAlign: 'center', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                        Exclusive VIP PASS
                      </h3>
                    </div>

                    {/* Sleek Allowance Indicator (Bottom Right) */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                      <span style={{ fontSize: '0.45rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '0.1rem' }}>
                        Allowance
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <span style={{ 
                          fontSize: '1.2rem', 
                          fontWeight: '900', 
                          lineHeight: '1',
                          background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}>
                          {passData.pass.totalLimit}
                        </span>
                        <span style={{ fontSize: '0.65rem', fontWeight: '700', color: '#ffffff', letterSpacing: '1px', lineHeight: '1.2', textAlign: 'right' }}>
                          MOVIES<br/><span style={{fontSize: '0.45rem', color: '#9ca3af'}}>PER MONTH</span>
                        </span>
                      </div>
                    </div>

                  </div>

                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '2rem' }}>
                <button className="portal-btn portal-btn-secondary" onClick={() => { setPassData(null); setFormData({name:'', dob:'', phone:'', email:''}); setPaymentMethodType('UPI_SOUNDBOX'); }}>
                  Create Next Pass
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {(userRole === 'OWNER' || userRole === 'ADMIN') && portalTab === 'STAFF' && (
        <div className="portal-card animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem' }}>Staff Directory</h2>
          <p style={{ color: '#9ca3af', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Create and manage Cashier logins for your cinema.</p>
          
          <form onSubmit={handleAddStaff} style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', alignItems: 'end', marginBottom: '2rem' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Cashier Username</label>
              <input type="text" className="ux-input" style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white' }} required value={newStaff.username} onChange={(e) => setNewStaff({...newStaff, username: e.target.value})} placeholder="cashier_name" />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Password</label>
              <input type="password" className="ux-input" style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white' }} required value={newStaff.password} onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} placeholder="••••••••" />
            </div>
            <button type="submit" className="portal-btn portal-btn-success" disabled={staffLoading} style={{ height: '48px' }}>
              {staffLoading ? 'Adding...' : 'Create Cashier Account'}
            </button>
          </form>

          {staffList.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <th style={{ padding: '1rem', color: '#9ca3af' }}>Username</th>
                    <th style={{ padding: '1rem', color: '#9ca3af' }}>Role</th>
                    <th style={{ padding: '1rem', color: '#9ca3af', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((staff: any) => (
                    <tr key={staff.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '1rem', fontWeight: 'bold' }}>{staff.username}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{ padding: '0.2rem 0.5rem', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', fontSize: '0.8rem' }}>{staff.role}</span>
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right' }}>
                        <button className="portal-btn portal-btn-danger" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }} onClick={() => handleDeleteStaff(staff.id)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
             <div style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
               No cashiers created yet.
             </div>
          )}
        </div>
      )}

      {/* Floating Toast Notifications */}
      {(settingsSuccess || settingsError || error) && (
        <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9999, padding: '1rem 1.5rem', borderRadius: '12px', background: (settingsSuccess) ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)', color: '#fff', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', gap: '0.75rem', animation: 'slideInRight 0.3s ease-out' }}>
          {settingsSuccess ? '✅' : '❌'} <span style={{ fontWeight: '600' }}>{settingsSuccess || settingsError || error}</span>
        </div>
      )}
    </div>
  );
}
