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
    cinemaName: 'Fusion Cinemas',
    whatsappNumber: '',
    upiId: '',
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
            setSettings(prev => ({
              ...prev,
              price: data.price,
              currency: data.currency,
              upiId: data.upiId,
              whatsappNumber: data.whatsappNumber || '9106504001',
              cinemaName: data.cinemaName || 'Fusion Cinemas',
              address: data.address || '',
              googleMapsUrl: data.googleMapsUrl || '',
              supportEmail: data.supportEmail || '',
              defaultCinemaId: data.defaultCinemaId
            }));
          } else {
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
            setSettings({
              price: data.cinema.price || 449,
              currency: data.cinema.currency || 'INR',
              cinemaName: data.cinema.name || 'Fusion Cinemas',
              upiId: data.cinema.upiId || 'samparkpandya@okaxis',
              whatsappNumber: data.cinema.whatsappNumber || '',
              address: data.cinema.address || '',
              googleMapsUrl: data.cinema.googleMapsUrl || '',
              supportEmail: data.cinema.supportEmail || '',
              defaultCinemaId: null
            });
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
        body: JSON.stringify({ email: formData.email, phone: formData.phone, cinemaName: settings.cinemaName, checkExisting: true }),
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

      const orderRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: settings.price, cinemaId: cId, passData: formData }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) throw new Error(orderData.error || 'Failed to initialize payment');

      if (orderData.id.startsWith('order_mock_')) {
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

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '', 
        amount: orderData.amount,
        currency: orderData.currency,
        name: settings.cinemaName,
        description: 'VIP Monthly Pass',
        order_id: orderData.id,
        handler: async function (response: any) {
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

  return (
    <main 
      className="container relative app-style-1"
    >
      <style dangerouslySetInnerHTML={{__html: `
        .ux-input { transition: all 0.2s; padding: 1rem; border-radius: 12px; outline: none; width: 100%; margin-top: 0.5rem; }
        .ux-input:focus { border-color: var(--primary) !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; }
      `}} />
      {/* Top Left Header / Brand */}
      <div className="brand-header app-style-2">
        <div className="app-style-3">
          <img src="/fusion-logo-transparent.png" alt="Logo" className="app-style-73" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {settings.cinemaName && (
              <h2 className="app-style-4">
                {settings.cinemaName}
              </h2>
            )}
            {settings.address && (
              <div style={{ marginTop: '0.2rem', maxWidth: '300px', lineHeight: '1.2' }}>
                {settings.googleMapsUrl ? (
                  <a href={settings.googleMapsUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8rem', color: '#9ca3af', textDecoration: 'none' }}>
                    🗺️ {settings.address}
                  </a>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>🗺️ {settings.address}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="app-style-5">
      {step < 3 ? (
        <div className="responsive-grid w-full">
          {/* Left Column: Hero Info */}
          <div className="hero-section animate-fade-in app-style-7">
            
            <h1 className="hero-title app-style-11">Unlimited Cinema.<br/>Premium Movie Experience.</h1>
            <p className="hero-subtitle">
              Experience the magic of the movies without limits. Secure your digital pass today and skip the ticket lines forever.
            </p>
            
            <ul className="hero-feature-list">
              <li className="hero-feature-item">
                <div className="hero-feature-icon app-style-12">✓</div>
                <span className="app-style-13">Watch up to 4 premium movies a month</span>
              </li>
              <li className="hero-feature-item">
                <div className="hero-feature-icon app-style-14">✓</div>
                <span className="app-style-15">Instant Digital QR Code access</span>
              </li>
              <li className="hero-feature-item">
                <div className="hero-feature-icon app-style-16">✓</div>
                <span className="app-style-17">Exclusive premiere invites</span>
              </li>
            </ul>

            <div style={{ marginTop: '3rem', padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '1rem', fontWeight: '500' }}>Already have a pass?</p>
              <a href="/renewal" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.08)', padding: '0.8rem 1.5rem', borderRadius: '12px', color: '#fff', textDecoration: 'none', fontWeight: '600', fontSize: '1rem', transition: 'all 0.2s ease', border: '1px solid rgba(255,255,255,0.1)' }} onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.12)'; e.currentTarget.style.borderColor = 'rgba(251,191,36,0.3)'; }} onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22h14a2 2 0 0 0 2-2V7.5L14.5 2H6a2 2 0 0 0-2 2v4"></path><polyline points="14 2 14 8 20 8"></polyline><path d="m3 15 2 2 4-4"></path></svg>
                Find My Digital Card
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: '0.25rem' }}><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
              </a>
            </div>
          </div>

          {/* Right Column: Checkout Form */}
          <div className="glass-panel animate-fade-in app-style-18">
            
            {step === 1 && (
              <div>
                <h2 className="title app-style-19">Get Your Pass</h2>
                <p className="subtitle app-style-20">Create your account to continue</p>

                {error && <div className="app-style-21">{error}</div>}

                <div className="input-group app-style-22">
                  <label htmlFor="name" className="app-style-23">Full Name</label>
                  <input className="ux-input app-style-74" type="text" id="name" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" />
                </div>
                <div className="input-group app-style-24">
                  <label htmlFor="dob" className="app-style-25">Date of Birth</label>
                  <input className="ux-input app-style-75" type="date" id="dob" name="dob" value={formData.dob} onChange={handleChange} />
                </div>
                <div className="input-group app-style-26">
                  <label htmlFor="phone" className="app-style-27">Phone Number</label>
                  <input className="ux-input app-style-76" type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="+1 234 567 8900" />
                </div>
                <div className="input-group app-style-28">
                  <label htmlFor="email" className="app-style-29">Email Address</label>
                  <input className="ux-input app-style-77" type="email" id="email" name="email" value={formData.email} onChange={handleChange} placeholder="john@example.com" />
                </div>

                <button type="button" className="btn" style={{ width: '100%', marginTop: '0.5rem', background: '#fbbf24', color: '#000', opacity: loading ? 0.7 : 1 }} onClick={() => handleNext()} disabled={loading}>
                  {loading ? 'Sending Code...' : 'Continue'}
                </button>
              </div>
            )}

            {step === 1.5 && (
              <div>
                <h2 className="title app-style-30">Verify Your Email</h2>
                <p className="subtitle app-style-31">We sent a 6-digit code to {formData.email}</p>

                {error && <div className="app-style-32">{error}</div>}

                <div className="input-group app-style-33">
                  <label htmlFor="otp" className="app-style-34">Verification Code</label>
                  <input className="ux-input app-style-78" type="text" id="otp" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="123456" maxLength={6} />
                </div>

                <div className="app-style-35">
                  <button type="button" className="btn btn-secondary app-style-36" onClick={() => setStep(1)} disabled={loading}>
                    Back
                  </button>
                  <button type="button" className="btn" style={{ flex: 2, background: 'var(--primary)', color: '#000', opacity: loading ? 0.7 : 1 }} onClick={() => handleVerifyOtp()} disabled={loading}>
                    {loading ? 'Verifying...' : 'Verify Code'}
                  </button>
                </div>
                
                <div className="app-style-37">
                  <button type="button" onClick={() => handleNext()} disabled={loading} className="app-style-38">
                    Didn&apos;t receive it? Resend Code
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="app-style-39">
                <h2 className="title app-style-40">Secure Checkout</h2>
                <p className="subtitle app-style-41">Complete your purchase to get your VIP Pass</p>
                
                <div className="app-style-42">
                  {settings.currency === 'INR' ? '₹' : '$'}{settings.price}<span className="app-style-43"> / month</span>
                </div>

                <div className="app-style-44">
                  <div className="app-style-45">
                    <span className="app-style-46">Plan</span>
                    <span className="app-style-47">VIP Unlimited</span>
                  </div>
                  <div className="app-style-48">
                    <span className="app-style-49">Valid At</span>
                    <span className="app-style-50">
                      {settings.cinemaName || 'All Fusion Cinemas'}
                    </span>
                  </div>
                  <div className="app-style-51">
                    <span className="app-style-52">Total</span>
                    <span className="app-style-53">{settings.currency === 'INR' ? '₹' : '$'}{settings.price}</span>
                  </div>
                </div>
                
                {error && <div className="app-style-54">{error}</div>}

                <div className="app-style-55">
                  <button className="btn btn-secondary app-style-56" onClick={() => setStep(1)}>
                    Back
                  </button>
                  <button className="btn btn-gold app-style-57" onClick={handleSubmitRequest} disabled={loading}>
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
        <div className="app-style-58">
          <div className="app-style-59">
            <h3 className="app-style-60">Test Payment Window</h3>
            <p className="app-style-61">
              You are currently using fake Razorpay keys in Vercel. 
              Click below to simulate a successful payment and generate your VIP pass!
            </p>
            <div className="app-style-62">
              <button 
                onClick={handleMockPayment}
                className="btn app-style-63"
              >
                Simulate Successful Payment
              </button>
              <button 
                onClick={() => setShowPopup(false)} className="app-style-64"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legal Footer for Razorpay Compliance */}
      <footer className="app-style-65">
        <div className="app-style-66">
          <a href="/terms" className="app-style-67">Terms & Conditions</a>
          <a href="/privacy" className="app-style-68">Privacy Policy</a>
          <a href="/refund" className="app-style-69">Cancellation & Refund Policy</a>
          <a href="/shipping" className="app-style-70">Shipping & Delivery Policy</a>
          <a href="/contact" className="app-style-71">Contact Us</a>
        </div>
        <p>© {new Date().getFullYear()} {settings.cinemaName}. All rights reserved.</p>
      </footer>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="app-style-72">Loading...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
