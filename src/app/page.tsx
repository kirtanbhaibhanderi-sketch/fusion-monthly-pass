'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Script from 'next/script';

declare global {
  interface Window {
    Razorpay: any;
  }
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const cinemaId = searchParams.get('cinemaId');
  const [settings, setSettings] = useState({
    price: 449,
    currency: 'INR',
    customBannerUrl: '',
    customLogoUrl: '',
    themeColor: '#fbbf24',
    themeStyle: 'DARK',
    cinemaName: 'Fusion Cinemas',
    upiId: 'samparkpandya@okaxis',
    whatsappNumber: '9106504001',
    address: '',
    googleMapsUrl: '',
    supportEmail: '',
    defaultCinemaId: null as string | null
  });

  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    phone: '',
    email: '',
  });

  const [step, setStep] = useState(1); // 1 = form, 1.5 = otp, 2 = payment, 3 = success
  const [passData, setPassData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPopup, setShowPopup] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  useEffect(() => {
    fetch('/api/admin/settings')
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          if (!cinemaId) {
            // Apply fallback cinema settings
            setSettings(prev => ({
              ...prev,
              price: data.price,
              currency: data.currency,
              upiId: data.upiId,
              whatsappNumber: data.whatsappNumber || '9106504001',
              cinemaName: data.cinemaName || 'Fusion Cinemas',
              address: data.address || '',
              customBannerUrl: data.customBannerUrl || '',
              customLogoUrl: data.customLogoUrl || '',
              themeColor: data.themeColor || '#fbbf24',
              themeStyle: data.themeStyle || 'DARK',
              googleMapsUrl: data.googleMapsUrl || '',
              supportEmail: data.supportEmail || '',
              defaultCinemaId: data.defaultCinemaId
            }));
          } else {
            // Apply global settings only
            setSettings(prev => ({ ...prev, price: data.price, currency: data.currency, upiId: data.upiId || prev.upiId }));
          }
        }
      })
      .catch(console.error);

    if (cinemaId) {
      fetch(`/api/cinema/${cinemaId}/settings`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.cinema) {
            setSettings(prev => ({
              ...prev,
              price: data.cinema.price || 449,
              currency: data.cinema.currency || 'INR',
              customBannerUrl: data.cinema.customBannerUrl || '',
              customLogoUrl: data.cinema.customLogoUrl || '',
              themeColor: data.cinema.themeColor || '#fbbf24',
              themeStyle: data.cinema.themeStyle || 'DARK',
              cinemaName: data.cinema.name,
              upiId: data.cinema.upiId || 'samparkpandya@okaxis',
              whatsappNumber: data.cinema.whatsappNumber || '',
              address: data.cinema.address || '',
              googleMapsUrl: data.cinema.googleMapsUrl || '',
              supportEmail: data.cinema.supportEmail || ''
            }));
          }
        })
        .catch(console.error);
    }
  }, [cinemaId]);

  const handleNext = async () => {
    if (!formData.name || !formData.dob || !formData.phone || !formData.email) {
      setError('Please fill all fields');
      return;
    }

    // Normalize phone number to match cashier logic
    let finalPhone = formData.phone.trim();
    if (finalPhone && !finalPhone.startsWith('+')) {
      finalPhone = finalPhone.replace(/^0+/, '');
      if (finalPhone.length === 12 && finalPhone.startsWith('91')) {
        finalPhone = '+' + finalPhone;
      } else {
        finalPhone = '+91' + finalPhone;
      }
    }
    setFormData({ ...formData, phone: finalPhone });

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, cinemaName: settings.cinemaName }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      
      setStep(1.5);
    } catch (err: any) {
      setError(err.message || 'Could not send verification code');
    }
    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }
    
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp: otpCode }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Invalid OTP');
      
      setStep(2);
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    }
    setLoading(false);
  };

  const handleSubmitRequest = async () => {
    setLoading(true);
    setError('');

    try {
      const cId = cinemaId || settings.defaultCinemaId;

      // 1. Create order
      const orderRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: settings.price, cinemaId: cId }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) throw new Error(orderData.error || 'Failed to initialize payment');

      // Check if it's a mock order (for testing without real API keys)
      if (orderData.id.startsWith('order_mock_')) {
        // Show our visual mock payment window instead of bypassing instantly
        setPassData({
          orderId: orderData.id,
          formData,
          cinemaId: cId,
          price: settings.price
        });
        setShowPopup(true);
        setLoading(false);
        return;
      }

      // 2. Init Razorpay
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '', 
        amount: orderData.amount,
        currency: orderData.currency,
        name: settings.cinemaName,
        description: 'VIP Monthly Pass',
        order_id: orderData.id,
        handler: async function (response: any) {
          // 3. Verify Payment
          setLoading(true);
          try {
            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                passData: { ...formData, cinemaId: cId, pricePaid: settings.price }
              }),
            });
            const verifyData = await verifyRes.json();
            
            if (verifyRes.ok) {
              // Redirect to digital pass directly!
              window.location.href = `/p/${verifyData.pass.id}`;
            } else {
              setError(verifyData.error || 'Payment verification failed');
              setLoading(false);
            }
          } catch (err: any) {
            setError(err.message || 'Verification error');
            setLoading(false);
          }
        },
        prefill: {
          name: formData.name,
          email: formData.email,
          contact: formData.phone
        },
        theme: {
          color: settings.themeColor
        }
      };

      if (!window.Razorpay) {
        throw new Error('Razorpay SDK failed to load');
      }

      const rzp1 = new window.Razorpay(options);
      rzp1.on('payment.failed', function (response: any) {
        setError(response.error.description || 'Payment failed');
      });
      rzp1.open();
    } catch (err: any) {
      setError(err.message || 'Request failed');
    }
    setLoading(false);
  };

  const handleMockPayment = async () => {
    setLoading(true);
    setShowPopup(false);
    try {
      const verifyRes = await fetch('/api/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_payment_id: 'pay_mock_' + Math.random().toString(36).substring(7),
          razorpay_order_id: passData.orderId,
          razorpay_signature: 'mock_signature',
          passData: { ...passData.formData, cinemaId: passData.cinemaId, pricePaid: passData.price }
        }),
      });
      const verifyData = await verifyRes.json();
      
      if (verifyRes.ok) {
        window.location.href = `/p/${verifyData.pass.id}`;
      } else {
        setError(verifyData.error || 'Mock Payment verification failed');
      }
    } catch (err: any) {
      setError(err.message || 'Mock Verification error');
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

  const displayLogoUrl = settings.customLogoUrl || null;

  return (
    <main 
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
        backgroundPosition: 'center'
      }}
    >
      <style dangerouslySetInnerHTML={{__html: `
        .ux-input { transition: all 0.2s; padding: 1rem; border-radius: 12px; outline: none; width: 100%; margin-top: 0.5rem; }
        .ux-input:focus { border-color: ${settings.themeColor} !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; }
      `}} />
      {/* Top Left Header / Brand */}
      <div className="brand-header" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {displayLogoUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={displayLogoUrl} alt={settings.cinemaName} style={{ height: '50px', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
          )}
          {settings.cinemaName && !displayLogoUrl && (
            <h2 style={{ margin: 0, fontSize: '1.8rem', fontWeight: '900', letterSpacing: '-0.5px', color: 'var(--text-color)', textShadow: '0 2px 10px rgba(0,0,0,0.2)' }}>
              {settings.cinemaName}
            </h2>
          )}
        </div>
        
        {settings.cinemaName && (
          <div style={{ marginTop: '0.75rem', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', padding: '0.4rem 1rem', borderRadius: '20px', display: 'inline-block', color: settings.themeColor, fontWeight: 'bold', fontSize: '0.85rem', border: '1px solid rgba(255,255,255,0.1)' }}>
            📍 Valid at {settings.cinemaName}
          </div>
        )}
      </div>
      
      <div style={{ paddingTop: '2rem', width: '100%' }}>
      {step < 3 ? (
        <div className="responsive-grid w-full">
          {error && <div style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</div>}
          {/* Left Column: Hero Info */}
          <div className="hero-section animate-fade-in" style={{ animationDelay: '0.1s' }}>
            
            {settings.address && (
              <div style={{ marginBottom: '1rem' }}>
                {settings.googleMapsUrl ? (
                  <a href={settings.googleMapsUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.9rem', color: '#9ca3af', textDecoration: 'underline', textUnderlineOffset: '4px', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    🗺️ {settings.address}
                  </a>
                ) : (
                  <span style={{ fontSize: '0.9rem', color: '#9ca3af' }}>{settings.address}</span>
                )}
              </div>
            )}
            
            <h1 className="hero-title" style={{ color: 'var(--text-color)' }}>Unlimited Cinema.<br/>One Monthly Pass.</h1>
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

                <div className="input-group" style={{ marginBottom: '1rem' }}>
                  <label htmlFor="name" style={{ color: 'var(--text-color)', display: 'block' }}>Full Name</label>
                  <input className="ux-input" type="text" id="name" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" style={{ color: 'var(--text-color)', background: isLight ? '#ffffff' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(128,128,128,0.3)' }} />
                </div>
                <div className="input-group" style={{ marginBottom: '1rem' }}>
                  <label htmlFor="dob" style={{ color: 'var(--text-color)', display: 'block' }}>Date of Birth</label>
                  <input className="ux-input" type="date" id="dob" name="dob" value={formData.dob} onChange={handleChange} style={{ color: 'var(--text-color)', background: isLight ? '#ffffff' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(128,128,128,0.3)' }} />
                </div>
                <div className="input-group" style={{ marginBottom: '1rem' }}>
                  <label htmlFor="phone" style={{ color: 'var(--text-color)', display: 'block' }}>Phone Number</label>
                  <input className="ux-input" type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="+1 234 567 8900" style={{ color: 'var(--text-color)', background: isLight ? '#ffffff' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(128,128,128,0.3)' }} />
                </div>
                <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                  <label htmlFor="email" style={{ color: 'var(--text-color)', display: 'block' }}>Email Address</label>
                  <input className="ux-input" type="email" id="email" name="email" value={formData.email} onChange={handleChange} placeholder="john@example.com" style={{ color: 'var(--text-color)', background: isLight ? '#ffffff' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(128,128,128,0.3)' }} />
                </div>

                <button type="button" className="btn" style={{ width: '100%', marginTop: '0.5rem', background: settings.themeColor, color: '#000', opacity: loading ? 0.7 : 1 }} onClick={() => handleNext()} disabled={loading}>
                  {loading ? 'Sending Code...' : 'Continue'}
                </button>
              </div>
            )}

            {step === 1.5 && (
              <div>
                <h2 className="title" style={{ color: 'var(--text-color)' }}>Verify Your Email</h2>
                <p className="subtitle" style={{ marginBottom: '1.5rem', fontSize: '0.95rem' }}>We sent a 6-digit code to {formData.email}</p>

                {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</div>}

                <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                  <label htmlFor="otp" style={{ color: 'var(--text-color)', display: 'block' }}>Verification Code</label>
                  <input className="ux-input" type="text" id="otp" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="123456" maxLength={6} style={{ color: 'var(--text-color)', background: isLight ? '#ffffff' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(128,128,128,0.3)', textAlign: 'center', fontSize: '1.5rem', letterSpacing: '8px' }} />
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1, padding: '0.8rem' }} onClick={() => setStep(1)} disabled={loading}>
                    Back
                  </button>
                  <button type="button" className="btn" style={{ flex: 2, background: settings.themeColor, color: '#000', opacity: loading ? 0.7 : 1 }} onClick={() => handleVerifyOtp()} disabled={loading}>
                    {loading ? 'Verifying...' : 'Verify Code'}
                  </button>
                </div>
                
                <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                  <button type="button" onClick={() => handleNext()} style={{ background: 'none', border: 'none', color: settings.themeColor, cursor: 'pointer', fontSize: '0.85rem' }} disabled={loading}>
                    Didn&apos;t receive it? Resend Code
                  </button>
                </div>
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
                  <button className="btn btn-gold" onClick={handleSubmitRequest} disabled={loading} style={{ flex: 2, padding: '1rem', fontSize: '1.1rem', background: settings.themeColor, color: '#000' }}>
                    {loading ? 'Submitting Request...' : 'Proceed to Payment'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
      </div>

      {showPopup && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', maxWidth: '400px', width: '90%', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
            <h3 style={{ color: 'var(--primary-color)', fontSize: '1.5rem', marginBottom: '1rem', marginTop: 0 }}>Test Payment Window</h3>
            <p style={{ color: 'var(--text-color)', marginBottom: '2rem', fontSize: '0.9rem', opacity: 0.8 }}>
              You are currently using fake Razorpay keys in Vercel. 
              Click below to simulate a successful payment and generate your VIP pass!
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <button 
                onClick={handleMockPayment}
                className="btn"
                style={{ backgroundColor: 'var(--primary-color)', color: '#000', padding: '1rem', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '1rem' }}
              >
                Simulate Successful Payment
              </button>
              <button 
                onClick={() => setShowPopup(false)}
                style={{ backgroundColor: 'transparent', color: 'var(--text-color)', padding: '0.8rem', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legal Footer for Razorpay Compliance */}
      <footer style={{ marginTop: '4rem', padding: '2rem 1rem', borderTop: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' }}>
        <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          <a href="/terms" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Terms & Conditions</a>
          <a href="/privacy" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Privacy Policy</a>
          <a href="/refund" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Cancellation & Refund Policy</a>
          <a href="/shipping" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Shipping & Delivery Policy</a>
          <a href="/contact" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Contact Us</a>
        </div>
        <p>© {new Date().getFullYear()} {settings.cinemaName}. All rights reserved.</p>
      </footer>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div style={{ color: 'white', padding: '2rem' }}>Loading...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
