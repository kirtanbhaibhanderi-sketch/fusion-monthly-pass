'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const cinemaId = searchParams.get('cinemaId');
  const [cinemaName, setCinemaName] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    phone: '',
    email: '',
  });

  const [step, setStep] = useState(1); // 1 = form, 2 = payment, 3 = success
  const [passData, setPassData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const [systemSettings, setSystemSettings] = useState({ price: 449, currency: 'INR', upiId: 'samparkpandya@okaxis' });

  // Fetch settings and cinema info on load
  useEffect(() => {
    fetch('/api/admin/settings')
      .then(res => res.json())
      .then(data => {
        if (!data.error) setSystemSettings(data);
      })
      .catch(console.error);

    if (cinemaId) {
      fetch('/api/admin/cinemas')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            const cinema = data.cinemas.find((c: any) => c.id === cinemaId);
            if (cinema) setCinemaName(cinema.name);
          }
        })
        .catch(console.error);
    }
  }, [cinemaId]);

  const handleNext = () => {
    if (!formData.name || !formData.dob || !formData.phone || !formData.email) {
      setError('Please fill all fields');
      return;
    }
    setError('');
    setStep(2);
  };

  const handlePayment = async () => {
    setLoading(true);
    setError('');
    try {
      // Include the dynamic price and cinemaId in the payload
      const payload = { ...formData, pricePaid: systemSettings.price, cinemaId };
      const res = await fetch('/api/pass/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok) {
        setPassData(data);
        setStep(3);
      } else {
        setError(data.error || 'Failed to generate pass');
      }
    } catch (err) {
      setError('An error occurred during payment');
    }
    setLoading(false);
  };

  const upiUrl = `upi://pay?pa=${systemSettings.upiId}&pn=FusionCinema&am=${systemSettings.price}&cu=${systemSettings.currency}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;

  return (
    <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
      
      {step < 3 ? (
        <div className="responsive-grid w-full">
          {/* Left Column: Hero Info */}
          <div className="hero-section animate-fade-in" style={{ animationDelay: '0.1s' }}>
            {cinemaName && <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.5rem 1rem', borderRadius: '20px', display: 'inline-block', marginBottom: '1rem', color: '#fbbf24', fontWeight: 'bold' }}>📍 Welcome to {cinemaName}</div>}
            <h1 className="hero-title">Unlimited Cinema.<br/>One Monthly Pass.</h1>
            <p className="hero-subtitle">
              Experience the magic of the movies without limits. Secure your digital pass today and skip the ticket lines forever.
            </p>
            
            <ul className="hero-feature-list">
              <li className="hero-feature-item">
                <div className="hero-feature-icon">✓</div>
                <span>Watch up to 4 premium movies a month</span>
              </li>
              <li className="hero-feature-item">
                <div className="hero-feature-icon">✓</div>
                <span>Instant Digital QR Code access</span>
              </li>
              <li className="hero-feature-item">
                <div className="hero-feature-icon">✓</div>
                <span>Exclusive premiere invites</span>
              </li>
              <li className="hero-feature-item">
                <div className="hero-feature-icon">✓</div>
                <span>Cancel anytime, no hidden fees</span>
              </li>
            </ul>
          </div>

          {/* Right Column: Checkout Form */}
          <div className="glass-panel animate-fade-in" style={{ animationDelay: '0.2s' }}>
            
            {step === 1 && (
              <div>
                <h2 className="title">Get Your Pass</h2>
                <p className="subtitle" style={{ marginBottom: '1.5rem', fontSize: '0.95rem' }}>Create your account to continue</p>

                {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</div>}

                <div className="input-group">
                  <label>Full Name</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" />
                </div>
                <div className="input-group">
                  <label>Date of Birth</label>
                  <input type="date" name="dob" value={formData.dob} onChange={handleChange} />
                </div>
                <div className="input-group">
                  <label>Phone Number</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+1 234 567 8900" />
                </div>
                <div className="input-group">
                  <label>Email Address</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="john@example.com" />
                </div>

                <button type="button" className="btn" style={{ width: '100%', marginTop: '0.5rem' }} onClick={() => handleNext()}>
                  Continue to Checkout
                </button>
              </div>
            )}

            {step === 2 && (
              <div style={{ textAlign: 'center' }}>
                <h2 className="title">Payment Checkout</h2>
                <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Scan the QR Code or pay directly</p>
                
                <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--success)', marginBottom: '0.5rem' }}>
                  {systemSettings.currency === 'INR' ? '₹' : '$'}{systemSettings.price}<span style={{ fontSize: '1rem', color: '#9ca3af', fontWeight: 'normal' }}> / month</span>
                </div>

                <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', display: 'inline-block', marginBottom: '1rem', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
                  <img src={qrImageUrl} alt="Payment QR Code" width="180" height="180" style={{ borderRadius: '8px' }} />
                  <p style={{ color: '#000', fontWeight: 'bold', marginTop: '1rem', fontSize: '0.9rem' }}>Scan with any Payment App</p>
                </div>

                {/* Mobile Direct Pay Buttons */}
                <div style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.25rem' }}>Or pay directly on your phone:</p>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                    <a href={upiUrl} className="btn" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', background: '#fff', color: '#000' }}>GPay</a>
                    <a href={upiUrl} className="btn" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', background: '#5f259f', color: '#fff' }}>PhonePe</a>
                    <a href={upiUrl} className="btn" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', background: '#00baf2', color: '#fff' }}>Paytm</a>
                  </div>
                </div>
                
                {error && <div style={{ color: 'var(--danger)', marginBottom: '1.5rem' }}>{error}</div>}

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                  <button className="btn btn-secondary" onClick={() => setStep(1)} style={{ flex: 1 }}>
                    Back
                  </button>
                  <button className="btn btn-success" onClick={handlePayment} disabled={loading} style={{ flex: 2 }}>
                    {loading ? 'Verifying...' : 'I Have Paid'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Step 3: Success Screen */
        <div className="glass-panel animate-fade-in" style={{ textAlign: 'center', maxWidth: '500px', margin: '0 auto', width: '100%' }}>
          <div style={{ width: '60px', height: '60px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '30px', margin: '0 auto 1.5rem' }}>
            ✓
          </div>
          <h2 className="title" style={{ color: 'var(--success)' }}>Payment Successful!</h2>
          <p className="subtitle">Your premium digital pass is ready. We've also emailed it to {passData.pass.email}.</p>
          
          <div className="pass-card" style={{ margin: '2rem auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ width: '40px', height: '30px', background: 'linear-gradient(135deg, #fbbf24, #d97706)', borderRadius: '6px', opacity: 0.8 }}></div>
              <div style={{ color: '#fbbf24', fontSize: '0.8rem', fontWeight: 'bold', letterSpacing: '2px' }}>VIP MEMBER</div>
            </div>
            
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem', textAlign: 'left', color: '#fff' }}>{passData.pass.name}</h3>
            <div style={{ color: '#9ca3af', fontSize: '0.85rem', textAlign: 'left', marginBottom: '0.5rem', fontWeight: '600' }}>MONTHLY PASS</div>
            <p style={{ color: '#fbbf24', fontSize: '0.75rem', textAlign: 'left' }}>Valid at: {cinemaName || 'Fusion Cinemas'}</p>
            
            <div className="pass-qr">
              <img src={passData.pass.qrCodeUrl} alt="QR Code" width="120" height="120" />
            </div>
            <p style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: '#9ca3af', letterSpacing: '2px' }}>ID: {passData.pass.id.split('-')[0].toUpperCase()}</p>

            <div className="pass-stats">
              <div className="stat-box">
                <div className="stat-value">{passData.pass.totalLimit}</div>
                <div className="stat-label">Total</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">{passData.pass.usesLeft}</div>
                <div className="stat-label">Left</div>
              </div>
            </div>
          </div>

          <button className="btn" style={{ width: '100%' }} onClick={() => window.location.reload()}>
            Return to Home
          </button>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div style={{ color: 'white', padding: '2rem' }}>Loading...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
