'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Script from 'next/script';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const cinemaId = searchParams.get('cinemaId');
  const [cinemaName, setCinemaName] = useState('');
  const [customBranding, setCustomBranding] = useState({ bannerUrl: '', logoUrl: '' });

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
    // Fetch global settings
    fetch('/api/admin/settings')
      .then(res => res.json())
      .then(data => {
        if (!data.error) setSystemSettings({ price: data.price, currency: data.currency, upiId: data.upiId || 'samparkpandya@okaxis' });
      })
      .catch(console.error);

    if (cinemaId) {
      // Fetch specific cinema settings
      fetch(`/api/cinema/${cinemaId}/settings`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.cinema) {
            setCinemaName(data.cinema.name);
            setCustomBranding({ bannerUrl: data.cinema.customBannerUrl || '', logoUrl: data.cinema.customLogoUrl || '' });
            
            // Override global price with custom price if set
            if (data.cinema.price) {
              setSystemSettings(prev => ({ ...prev, price: data.cinema.price, currency: data.cinema.currency || prev.currency }));
            }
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
      // 1. Create order on our backend
      const orderRes = await fetch('/api/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: systemSettings.price, currency: systemSettings.currency }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        throw new Error(orderData.error || 'Failed to create payment order');
      }

      // 2. Initialize Razorpay Checkout
      const options = {
        key: 'rzp_test_T4HCrpy9Ma1eKg', // HARDCODED TO PREVENT VERCEL ENV TYPOS
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: "Fusion Cinemas",
        description: "VIP Monthly Pass",
        order_id: orderData.order.id,
        handler: async function (response: any) {
          // 3. On successful payment, create the pass
          try {
            const payload = { 
              ...formData, 
              pricePaid: systemSettings.price, 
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
              setError(passData.error || 'Payment successful, but failed to generate pass. Contact support.');
            }
          } catch (err) {
            setError('An error occurred during pass generation. Contact support.');
          }
        },
        prefill: {
          name: formData.name || "Test User",
          email: formData.email || "test@example.com",
          contact: "9999999999" // Hardcode a valid fake phone number to completely prevent strict validation crashes
        },
        theme: {
          color: "#fbbf24" // Gold Premium Color
        }
      };

      const rzp = new (window as any).Razorpay(options);
      
      rzp.on('payment.failed', function (response: any) {
        console.error("Razorpay Error:", response.error);
        setError(`Payment failed: ${response.error.description || response.error.reason || 'Unknown error'}`);
      });
      
      rzp.open();

    } catch (err: any) {
      setError(err.message || 'Payment initiation failed');
    }
    setLoading(false);
  };

  return (
    <div 
      className="container relative" 
      style={{ 
        minHeight: '100vh', 
        paddingTop: '2rem', 
        paddingBottom: '2rem',
        backgroundImage: customBranding.bannerUrl ? `linear-gradient(rgba(15, 23, 42, 0.8), rgba(30, 27, 75, 0.9)), url(${customBranding.bannerUrl})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}
    >
      
      {step < 3 ? (
        <div className="responsive-grid w-full">
          {error && <div style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</div>}
          {/* Left Column: Hero Info */}
          <div className="hero-section animate-fade-in" style={{ animationDelay: '0.1s' }}>
            {cinemaName && <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.5rem 1rem', borderRadius: '20px', display: 'inline-block', marginBottom: '1rem', color: '#fbbf24', fontWeight: 'bold' }}>📍 Welcome to {cinemaName}</div>}
            
            {customBranding.logoUrl ? (
              <img src={customBranding.logoUrl} alt={cinemaName} style={{ height: '80px', marginBottom: '1.5rem', objectFit: 'contain' }} />
            ) : (
              <h1 className="hero-title">Unlimited Cinema.<br/>One Monthly Pass.</h1>
            )}
            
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
                <h2 className="title">Secure Checkout</h2>
                <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Complete your purchase to get your VIP Pass</p>
                
                <div style={{ fontSize: '3rem', fontWeight: '800', color: 'var(--gold-primary)', marginBottom: '0.5rem' }}>
                  {systemSettings.currency === 'INR' ? '₹' : '$'}{systemSettings.price}<span style={{ fontSize: '1rem', color: '#9ca3af', fontWeight: 'normal' }}> / month</span>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '16px', display: 'inline-block', marginBottom: '2rem', width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: '#9ca3af' }}>Plan</span>
                    <span style={{ fontWeight: 'bold' }}>VIP Unlimited</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: '#9ca3af' }}>Valid At</span>
                    <span style={{ fontWeight: 'bold' }}>{cinemaName || 'All Fusion Cinemas'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <span style={{ color: '#9ca3af' }}>Total</span>
                    <span style={{ fontWeight: 'bold', color: 'var(--gold-primary)' }}>{systemSettings.currency === 'INR' ? '₹' : '$'}{systemSettings.price}</span>
                  </div>
                </div>
                
                {error && <div style={{ color: 'var(--danger)', marginBottom: '1.5rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>{error}</div>}

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                  <button className="btn btn-secondary" onClick={() => setStep(1)} style={{ flex: 1 }}>
                    Back
                  </button>
                  <button className="btn btn-gold" onClick={handleRazorpayPayment} disabled={loading} style={{ flex: 2, padding: '1rem', fontSize: '1.1rem' }}>
                    {loading ? 'Opening Secure Payment...' : 'Pay with Razorpay 🔒'}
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
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Suspense fallback={<div style={{ color: 'white', padding: '2rem' }}>Loading...</div>}>
        <CheckoutContent />
      </Suspense>
    </>
  );
}
