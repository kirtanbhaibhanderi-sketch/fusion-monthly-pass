'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Script from 'next/script';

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

  const [step, setStep] = useState(1); // 1 = form, 2 = payment, 3 = success
  const [passData, setPassData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPopup, setShowPopup] = useState(false);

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

  const handleNext = () => {
    if (!formData.name || !formData.dob || !formData.phone || !formData.email) {
      setError('Please fill all fields');
      return;
    }
    setError('');
    setStep(2);
  };

  const handleSubmitRequest = async () => {
    setLoading(true);
    setError('');

    try {
      const payload = { 
        ...formData, 
        pricePaid: settings.price, 
        cinemaId: cinemaId || settings.defaultCinemaId,
        isCashier: false,
        isPaid: false // Mark as pending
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
        setError(passData.error || 'Failed to submit request.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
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

                <div className="input-group">
                  <label htmlFor="name" style={{ color: 'var(--text-color)' }}>Full Name</label>
                  <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" style={{ color: 'white' }} />
                </div>
                <div className="input-group">
                  <label htmlFor="dob" style={{ color: 'var(--text-color)' }}>Date of Birth</label>
                  <input type="date" id="dob" name="dob" value={formData.dob} onChange={handleChange} style={{ color: 'white' }} />
                </div>
                <div className="input-group">
                  <label htmlFor="phone" style={{ color: 'var(--text-color)' }}>Phone Number</label>
                  <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="+1 234 567 8900" style={{ color: 'white' }} />
                </div>
                <div className="input-group">
                  <label htmlFor="email" style={{ color: 'var(--text-color)' }}>Email Address</label>
                  <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} placeholder="john@example.com" style={{ color: 'white' }} />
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
                  <button className="btn btn-gold" onClick={handleSubmitRequest} disabled={loading} style={{ flex: 2, padding: '1rem', fontSize: '1.1rem', background: settings.themeColor, color: '#000' }}>
                    {loading ? 'Submitting Request...' : 'Proceed to Payment'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Step 3: Success Screen (Pending Payment) */
        <div className="glass-panel animate-fade-in" style={{ textAlign: 'center', maxWidth: '500px', margin: '0 auto', width: '100%', background: 'var(--card-bg)' }}>
          <div style={{ width: '60px', height: '60px', background: 'rgba(234, 179, 8, 0.1)', color: '#eab308', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '30px', margin: '0 auto 1.5rem' }}>
            ⏳
          </div>
          <h2 className="title" style={{ color: '#eab308' }}>Almost Done!</h2>
          <p className="subtitle" style={{ marginBottom: '2rem' }}>To receive your digital card, please complete your payment via UPI and send us a screenshot on WhatsApp.</p>
          
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '16px', marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-color)' }}>1. Scan to Pay {settings.currency === 'INR' ? '₹' : '$'}{settings.price}</h3>
            
            <div style={{ background: 'white', padding: '1rem', borderRadius: '12px', display: 'inline-block', marginBottom: '1rem' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${settings.upiId}&pn=${settings.cinemaName}&am=${settings.price}&cu=INR&tn=Monthly VIP Pass`)}`} 
                alt="UPI QR Code" 
                style={{ width: '150px', height: '150px' }}
              />
            </div>
            <div style={{ fontSize: '0.9rem', color: '#9ca3af', fontFamily: 'monospace', marginBottom: '1rem' }}>UPI ID: {settings.upiId}</div>
            
            {/* Razorpay-style Square UPI Buttons */}
            <div style={{ marginTop: '1rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.8rem', textAlign: 'center' }}>
                Or Pay instantly using
              </div>
              <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                
                {/* GPay Square */}
                <a 
                  href={`upi://pay?pa=${settings.upiId}&pn=${encodeURIComponent(settings.cinemaName)}&am=${settings.price}&cu=INR&tn=${encodeURIComponent('Monthly VIP Pass')}`}
                  style={{ width: '70px', height: '70px', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textDecoration: 'none', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', transition: 'transform 0.2s ease' }}
                >
                  <span style={{ fontSize: '1.2rem', fontWeight: '700', letterSpacing: '-0.5px' }}>
                    <span style={{ color: '#4285F4' }}>G</span>
                    <span style={{ color: '#5F6368' }}>Pay</span>
                  </span>
                </a>

                {/* PhonePe Square */}
                <a 
                  href={`upi://pay?pa=${settings.upiId}&pn=${encodeURIComponent(settings.cinemaName)}&am=${settings.price}&cu=INR&tn=${encodeURIComponent('Monthly VIP Pass')}`}
                  style={{ width: '70px', height: '70px', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textDecoration: 'none', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', transition: 'transform 0.2s ease' }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: '800', color: '#5f259f', letterSpacing: '-0.5px' }}>
                    PhonePe
                  </span>
                </a>

                {/* Paytm Square */}
                <a 
                  href={`upi://pay?pa=${settings.upiId}&pn=${encodeURIComponent(settings.cinemaName)}&am=${settings.price}&cu=INR&tn=${encodeURIComponent('Monthly VIP Pass')}`}
                  style={{ width: '70px', height: '70px', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textDecoration: 'none', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', transition: 'transform 0.2s ease' }}
                >
                  <span style={{ fontSize: '0.9rem', fontWeight: '900', color: '#002970', letterSpacing: '-0.5px' }}>
                    Pay<span style={{ color: '#00baf2' }}>tm</span>
                  </span>
                </a>

                {/* Generic UPI Square */}
                <a 
                  href={`upi://pay?pa=${settings.upiId}&pn=${encodeURIComponent(settings.cinemaName)}&am=${settings.price}&cu=INR&tn=${encodeURIComponent('Monthly VIP Pass')}`}
                  style={{ width: '70px', height: '70px', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textDecoration: 'none', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', transition: 'transform 0.2s ease' }}
                >
                  <span style={{ fontSize: '1.2rem', fontWeight: '900', fontStyle: 'italic', letterSpacing: '1px' }}>
                    <span style={{ color: '#f57f20' }}>U</span>
                    <span style={{ color: '#4db749' }}>P</span>
                    <span style={{ color: '#f57f20' }}>I</span>
                  </span>
                </a>

              </div>
            </div>
          </div>

          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '16px', marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-color)' }}>2. Send Screenshot</h3>
            <button 
              onClick={() => setShowPopup(true)}
              className="btn" 
              style={{ width: '100%', background: '#25D366', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', border: 'none' }}
            >
              📱 Send Screenshot on WhatsApp
            </button>
            {!settings.whatsappNumber && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.5rem' }}>WhatsApp number not configured by cinema owner.</p>}
          </div>

          <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: '1rem' }}>
            Once we verify your payment, your Digital VIP Pass will be generated and emailed to <b>{passData?.pass?.email}</b> automatically.
          </p>

          <button className="btn btn-secondary" style={{ width: '100%', marginTop: '1rem' }} onClick={() => window.location.reload()}>
            Return to Home
          </button>

          {/* Popup Modal */}
          {showPopup && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
              <div className="card animate-fade-in" style={{ background: 'var(--bg-color)', maxWidth: '450px', width: '100%', textAlign: 'center', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✉️</div>
                <h3 style={{ fontSize: '1.5rem', color: 'var(--text-color)', marginBottom: '1rem' }}>Almost Finished!</h3>
                <p style={{ color: '#9ca3af', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                  Your Digital VIP Card will be generated and emailed directly to <strong style={{ color: 'var(--text-color)' }}>{passData?.pass?.email}</strong> as soon as we cross-confirm your payment.
                </p>
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '12px', marginBottom: '2rem' }}>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#9ca3af' }}>If you have any queries, please contact us at:</p>
                  <p style={{ margin: '0.5rem 0 0 0', fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--text-color)' }}>{settings.whatsappNumber}</p>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <a 
                    href={settings.whatsappNumber 
                      ? `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello, I just paid ${settings.currency === 'INR' ? '₹' : '$'}${settings.price} for a Monthly VIP Pass under the name ${passData?.pass?.name}. Here is my screenshot:`)}`
                      : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-success" 
                    style={{ background: '#25D366', color: 'white', border: 'none', padding: '1rem', fontSize: '1.1rem' }}
                    onClick={() => setShowPopup(false)}
                  >
                    Proceed to WhatsApp
                  </a>
                  <button className="btn btn-secondary" onClick={() => setShowPopup(false)} style={{ background: 'transparent', border: 'none', color: '#9ca3af' }}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      </div>

      {/* Legal Footer for Razorpay Compliance */}
      <footer style={{ marginTop: '4rem', padding: '2rem 1rem', borderTop: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' }}>
        <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          <a href="/terms" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Terms & Conditions</a>
          <a href="/privacy" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Privacy Policy</a>
          <a href="/refund" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Cancellation & Refund Policy</a>
          {settings.supportEmail && (
            <a href={`mailto:${settings.supportEmail}`} style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Contact Support</a>
          )}
        </div>
        <p>© {new Date().getFullYear()} {settings.cinemaName}. All rights reserved.</p>
      </footer>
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
