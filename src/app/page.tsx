'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Script from 'next/script';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const cinemaId = searchParams.get('cinemaId');
  const [cinemaName, setCinemaName] = useState('');
  const [settings, setSettings] = useState({
    price: 449,
    currency: 'INR',
    customBannerUrl: '',
    customLogoUrl: '',
    themeColor: '#fbbf24',
    themeStyle: 'DARK',
    cinemaName: 'Fusion Cinemas',
    upiId: 'samparkpandya@okaxis'
  });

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

  useEffect(() => {
    fetch('/api/admin/settings')
      .then(res => res.json())
      .then(data => {
        if (!data.error) setSettings(prev => ({ ...prev, price: data.price, currency: data.currency, upiId: data.upiId || prev.upiId }));
      })
      .catch(console.error);

    if (cinemaId) {
      fetch(`/api/cinema/${cinemaId}/settings`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.cinema) {
            setSettings({
              price: data.cinema.price || 449,
              currency: data.cinema.currency || 'INR',
              customBannerUrl: data.cinema.customBannerUrl || '',
              customLogoUrl: data.cinema.customLogoUrl || '',
              themeColor: data.cinema.themeColor || '#fbbf24',
              themeStyle: data.cinema.themeStyle || 'DARK',
              cinemaName: data.cinema.name,
              upiId: data.cinema.upiId || 'samparkpandya@okaxis'
            });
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

  const handleRazorpayPayment = async () => {
    setLoading(true);
    setError('');

    try {
      const orderRes = await fetch('/api/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: settings.price, currency: settings.currency }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) throw new Error(orderData.error || 'Failed to create payment order');

      const options = {
        key: 'rzp_test_T4HCrpy9Ma1eKg',
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: settings.cinemaName,
        description: "VIP Monthly Pass",
        order_id: orderData.order.id,
        handler: async function (response: any) {
          try {
            const payload = { 
              ...formData, 
              pricePaid: settings.price, 
              cinemaId,
              isCashier: false,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            };

            const passRes = await fetch('/api/pass/create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            
            const passData = await passRes.json();
            if (passRes.ok) {
              setPassData(passData);
              setStep(3);
            } else {
              setError(passData.error || 'Payment successful, but failed to generate pass.');
            }
          } catch (err) {
            setError('An error occurred during pass generation.');
          }
        },
        prefill: { name: formData.name, email: formData.email, contact: formData.phone },
        theme: { color: settings.themeColor }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', (response: any) => setError(`Payment failed: ${response.error.description}`));
      rzp.open();
    } catch (err: any) {
      setError(err.message || 'Payment initiation failed');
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

  const displayLogoUrl = settings.customLogoUrl || (settings.cinemaName ? `https://ui-avatars.com/api/?name=${encodeURIComponent(settings.cinemaName)}&background=${settings.themeColor.replace('#', '')}&color=fff&bold=true&size=128` : null);

  return (
    <div 
      className="container relative" 
      style={{ 
        ...themeStyles,
        backgroundColor: 'var(--bg-color)',
        color: 'var(--text-color)',
        minHeight: '100vh', 
        paddingTop: '2rem', 
        paddingBottom: '2rem',
        backgroundImage: settings.customBannerUrl ? `linear-gradient(rgba(15, 23, 42, 0.8), rgba(30, 27, 75, 0.9)), url(${settings.customBannerUrl})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        transition: 'all 0.3s'
      }}
    >
      
      {step < 3 ? (
        <div className="responsive-grid w-full">
          {error && <div style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</div>}
          {/* Left Column: Hero Info */}
          <div className="hero-section animate-fade-in" style={{ animationDelay: '0.1s' }}>
            {settings.cinemaName && <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.5rem 1rem', borderRadius: '20px', display: 'inline-block', marginBottom: '1rem', color: settings.themeColor, fontWeight: 'bold' }}>📍 Welcome to {settings.cinemaName}</div>}
            
            {displayLogoUrl ? (
              <div style={{ background: '#ffffff', padding: '0.75rem 1.5rem', borderRadius: '100px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginBottom: '1.5rem' }}>
                <img src={displayLogoUrl} alt={settings.cinemaName} style={{ height: '45px', borderRadius: settings.customLogoUrl ? '0' : '22.5px', objectFit: 'contain' }} />
                {!settings.customLogoUrl && <span style={{ marginLeft: '0.75rem', fontWeight: '800', fontSize: '1.25rem', color: '#111827', letterSpacing: '-0.5px' }}>{settings.cinemaName}</span>}
              </div>
            ) : (
              <h1 className="hero-title" style={{ color: 'var(--text-color)' }}>Unlimited Cinema.<br/>One Monthly Pass.</h1>
            )}
            
            <p className="hero-subtitle">
              Experience the magic of the movies without limits. Secure your digital pass today and skip the ticket lines forever.
            </p>
            
            <ul className="hero-feature-list">
              <li className="hero-feature-item">
                <div className="hero-feature-icon" style={{ color: settings.themeColor }}>✓</div>
                <span style={{ color: 'var(--text-color)' }}>Watch up to 4 premium movies a month</span>
              </li>
              <li className="hero-feature-item">
                <div className="hero-feature-icon" style={{ color: settings.themeColor }}>✓</div>
                <span style={{ color: 'var(--text-color)' }}>Instant Digital QR Code access</span>
              </li>
              <li className="hero-feature-item">
                <div className="hero-feature-icon" style={{ color: settings.themeColor }}>✓</div>
                <span style={{ color: 'var(--text-color)' }}>Exclusive premiere invites</span>
              </li>
            </ul>
          </div>

          {/* Right Column: Checkout Form */}
          <div className="glass-panel animate-fade-in" style={{ animationDelay: '0.2s', background: 'var(--card-bg)' }}>
            
            {step === 1 && (
              <div>
                <h2 className="title" style={{ color: 'var(--text-color)' }}>Get Your Pass</h2>
                <p className="subtitle" style={{ marginBottom: '1.5rem', fontSize: '0.95rem' }}>Create your account to continue</p>

                {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</div>}

                <div className="input-group">
                  <label style={{ color: 'var(--text-color)' }}>Full Name</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" style={{ color: 'white' }} />
                </div>
                <div className="input-group">
                  <label style={{ color: 'var(--text-color)' }}>Date of Birth</label>
                  <input type="date" name="dob" value={formData.dob} onChange={handleChange} style={{ color: 'white' }} />
                </div>
                <div className="input-group">
                  <label style={{ color: 'var(--text-color)' }}>Phone Number</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+1 234 567 8900" style={{ color: 'white' }} />
                </div>
                <div className="input-group">
                  <label style={{ color: 'var(--text-color)' }}>Email Address</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="john@example.com" style={{ color: 'white' }} />
                </div>

                <button type="button" className="btn" style={{ width: '100%', marginTop: '0.5rem', background: settings.themeColor, color: '#000' }} onClick={() => handleNext()}>
                  Continue to Checkout
                </button>
              </div>
            )}

            {step === 2 && (
              <div style={{ textAlign: 'center' }}>
                <h2 className="title" style={{ color: 'var(--text-color)' }}>Secure Checkout</h2>
                <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Complete your purchase to get your VIP Pass</p>
                
                <div style={{ fontSize: '3rem', fontWeight: '800', color: settings.themeColor, marginBottom: '0.5rem' }}>
                  {settings.currency === 'INR' ? '₹' : '$'}{settings.price}<span style={{ fontSize: '1rem', color: '#9ca3af', fontWeight: 'normal' }}> / month</span>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '16px', display: 'inline-block', marginBottom: '2rem', width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: '#9ca3af' }}>Plan</span>
                    <span style={{ fontWeight: 'bold', color: 'var(--text-color)' }}>VIP Unlimited</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: '#9ca3af' }}>Valid At</span>
                    <span style={{ fontWeight: 'bold', color: 'var(--text-color)' }}>{settings.cinemaName || 'All Fusion Cinemas'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <span style={{ color: '#9ca3af' }}>Total</span>
                    <span style={{ fontWeight: 'bold', color: settings.themeColor }}>{settings.currency === 'INR' ? '₹' : '$'}{settings.price}</span>
                  </div>
                </div>
                
                {error && <div style={{ color: 'var(--danger)', marginBottom: '1.5rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>{error}</div>}

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                  <button className="btn btn-secondary" onClick={() => setStep(1)} style={{ flex: 1 }}>
                    Back
                  </button>
                  <button className="btn btn-gold" onClick={handleRazorpayPayment} disabled={loading} style={{ flex: 2, padding: '1rem', fontSize: '1.1rem', background: settings.themeColor, color: '#000' }}>
                    {loading ? 'Opening Secure Payment...' : 'Pay with Razorpay 🔒'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Step 3: Success Screen */
        <div className="glass-panel animate-fade-in" style={{ textAlign: 'center', maxWidth: '500px', margin: '0 auto', width: '100%', background: 'var(--card-bg)' }}>
          <div style={{ width: '60px', height: '60px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '30px', margin: '0 auto 1.5rem' }}>
            ✓
          </div>
          <h2 className="title" style={{ color: 'var(--success)' }}>Payment Successful!</h2>
          <p className="subtitle">Your premium digital pass is ready. We've also emailed it to {passData.pass.email}.</p>
          
          <div className="pass-card" style={{ margin: '2rem auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ width: '40px', height: '30px', background: `linear-gradient(135deg, ${settings.themeColor}, #d97706)`, borderRadius: '6px', opacity: 0.8 }}></div>
              <div style={{ color: settings.themeColor, fontSize: '0.8rem', fontWeight: 'bold', letterSpacing: '2px' }}>VIP MEMBER</div>
            </div>
            
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem', textAlign: 'left', color: '#fff' }}>{passData.pass.name}</h3>
            <div style={{ color: '#9ca3af', fontSize: '0.85rem', textAlign: 'left', marginBottom: '0.5rem', fontWeight: '600' }}>MONTHLY PASS</div>
            <p style={{ color: settings.themeColor, fontSize: '0.75rem', textAlign: 'left' }}>Valid at: {settings.cinemaName || 'Fusion Cinemas'}</p>
            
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

          <button className="btn" style={{ width: '100%', background: settings.themeColor, color: '#000' }} onClick={() => window.location.reload()}>
            Return to Home
          </button>
        </div>
      )}

      {/* Legal Footer for Razorpay Compliance */}
      <footer style={{ marginTop: '4rem', padding: '2rem 1rem', borderTop: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' }}>
        <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          <a href="/terms" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Terms & Conditions</a>
          <a href="/privacy" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Privacy Policy</a>
          <a href="/refund" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Cancellation & Refund Policy</a>
          <a href="/contact" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Contact Us</a>
        </div>
        <p>© 2026 Fusion Cinemas. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Suspense fallback={<div style={{ color: 'white', padding: '2rem' }}>Loading...</div>}>
        <CheckoutContent />
      </Suspense>
    </>
  );
}
