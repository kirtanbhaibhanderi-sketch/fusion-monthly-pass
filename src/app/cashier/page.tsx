'use client';

import { useState } from 'react';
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

  return (
    <div className="container" style={{ maxWidth: '800px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="title" style={{ textAlign: 'left', marginBottom: '0' }}>Cashier Portal</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => setShowScanner(!showScanner)}>
            {showScanner ? 'Close Scanner' : '📷 Scan VIP Card'}
          </button>
          <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => window.location.href = '/admin'}>
            ⚙️ Admin Dashboard
          </button>
          <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {showScanner ? (
        <div className="card animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h2 style={{ textAlign: 'center', marginBottom: '1rem' }}>Scan VIP Pass</h2>
          <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '2rem' }}>Point your camera at the customer's QR Code.</p>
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
              <img src={passData.pass.qrCodeUrl} alt="QR Code" width="120" height="120" />
            </div>
            <p style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: '#9ca3af', letterSpacing: '2px' }}>ID: {passData.pass.id.split('-')[0].toUpperCase()}</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '2rem' }}>
            <a 
              href={`https://wa.me/${passData.pass.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${passData.pass.name}! 🎬\n\nYour Monthly Cinema Pass is ready! You can view your Digital Card and QR code here:\n\n${typeof window !== 'undefined' ? window.location.origin : ''}/scan?id=${passData.pass.id}\n\nPlease present this QR code at the entrance.`)}`}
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
  );
}
