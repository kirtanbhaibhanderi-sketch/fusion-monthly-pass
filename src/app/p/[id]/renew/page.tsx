'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function RenewPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const [passData, setPassData] = useState<any>(null);
  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Load Razorpay Script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    // Initialize Order & Fetch Pass Details
    fetch(`/api/pass/${id}/renew`, { method: 'POST' })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          setError(data.error);
        } else {
          setPassData(data.passDetails);
          setOrderData(data);
        }
        setLoading(false);
      })
      .catch(err => {
        setError('Failed to initialize renewal order.');
        setLoading(false);
      });
  }, [id]);

  const handleRenew = async () => {
    if (!orderData) return;
    setProcessing(true);
    setError('');
    
    try {
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: orderData.cinemaName,
        description: 'Monthly VIP Pass Renewal',
        order_id: orderData.order.id,
        handler: async function (response: any) {
          try {
            // Verify Payment
            const verifyRes = await fetch(`/api/pass/${id}/renew-verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            
            if (verifyRes.ok) {
              setSuccess(true);
              setTimeout(() => {
                router.push(`/p/${id}`);
              }, 3000);
            } else {
              setError(verifyData.error || 'Payment verification failed');
            }
          } catch (err: any) {
            setError(err.message);
          } finally {
            setProcessing(false);
          }
        },
        prefill: {
          name: passData?.name || '',
          email: passData?.email || '',
          contact: passData?.phone || '',
        },
        theme: {
          color: orderData.themeColor || '#fbbf24',
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        setError('Payment Failed: ' + response.error.description);
        setProcessing(false);
      });
      rzp.open();

    } catch (err: any) {
      setError(err.message);
      setProcessing(false);
    }
  };

  // -------------------------------------------------------------
  // UI CONSTANTS FOR CONSISTENCY
  // -------------------------------------------------------------
  const bgStyle = {
    minHeight: '100vh', 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: '#020617', // Match Digital Card background exactly
    color: 'white', 
    padding: '1rem', 
    position: 'relative' as 'relative', 
    overflow: 'hidden'
  };

  const AmbientLights = () => (
    <>
      <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '50vw', height: '50vw', borderRadius: '50%', background: orderData?.themeColor || '#fbbf24', opacity: 0.15, filter: 'blur(100px)', zIndex: 0, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: '50vw', height: '50vw', borderRadius: '50%', background: orderData?.themeColor || '#fbbf24', opacity: 0.1, filter: 'blur(100px)', zIndex: 0, pointerEvents: 'none' }} />
    </>
  );

  const glassCardStyle = {
    position: 'relative' as 'relative', 
    zIndex: 1, 
    background: 'rgba(255, 255, 255, 0.03)', 
    backdropFilter: 'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    padding: '2.5rem', 
    borderRadius: '24px', 
    border: '1px solid rgba(255, 255, 255, 0.08)', 
    maxWidth: '420px', 
    width: '100%',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
  };

  if (loading) {
    return (
      <main style={bgStyle}>
        <div style={{ ...glassCardStyle, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '4rem 2rem' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid rgba(251, 191, 36, 0.3)', borderTopColor: '#fbbf24', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <p style={{ marginTop: '1.5rem', color: '#9ca3af', letterSpacing: '1px', fontSize: '0.9rem', fontWeight: '500' }}>Initializing Secure Checkout...</p>
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </div>
      </main>
    );
  }

  if (error && !passData) {
    return (
      <main style={bgStyle}>
        <div style={{ ...glassCardStyle, textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem', color: '#f87171' }}>Connection Failed</h2>
          <p style={{ fontSize: '0.9rem', color: '#9ca3af' }}>{error}</p>
        </div>
      </main>
    );
  }

  if (success) {
    return (
      <main style={bgStyle}>
        <AmbientLights />
        <div style={{ ...glassCardStyle, textAlign: 'center', border: '1px solid rgba(74, 222, 128, 0.2)', background: 'rgba(74, 222, 128, 0.05)' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1.5rem', animation: 'bounce 2s infinite' }}>🎉</div>
          <h1 style={{ color: '#4ade80', marginBottom: '1rem', fontSize: '2rem', fontWeight: '900', letterSpacing: '-0.5px' }}>Renewal Successful!</h1>
          <p style={{ color: '#d1d5db', marginBottom: '2.5rem', lineHeight: '1.6' }}>Your digital card has been permanently extended and reloaded with new tickets!</p>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.2)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <span style={{ fontSize: '0.9rem', color: '#9ca3af' }}>Redirecting to your wallet...</span>
          </div>
        </div>
        <style>{`@keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }`}</style>
      </main>
    );
  }

  return (
    <main style={bgStyle}>
      <AmbientLights />
      
      <div style={glassCardStyle}>
        
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '20px', background: `linear-gradient(135deg, ${orderData?.themeColor || '#fbbf24'} 0%, #d97706 100%)`, marginBottom: '1.5rem', boxShadow: `0 10px 25px -5px ${orderData?.themeColor || '#fbbf24'}88` }}>
            <span style={{ fontSize: '2rem' }}>✨</span>
          </div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: '900', marginBottom: '0.5rem', letterSpacing: '-1px' }}>
            VIP Renewal
          </h1>
          <p style={{ color: '#9ca3af', fontSize: '1rem' }}>Reactivate your permanent digital card.</p>
        </div>

        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '16px', padding: '1.5rem', marginBottom: '2.5rem', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', marginBottom: '1rem' }}>
            <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Cardholder</span>
            <span style={{ fontWeight: '600', color: 'white' }}>{passData?.name}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', marginBottom: '1rem' }}>
            <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Validity Extension</span>
            <span style={{ fontWeight: '600', color: orderData?.themeColor || '#fbbf24' }}>+ 30 Days</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Tickets Reloaded</span>
            <span style={{ fontWeight: '600', color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: orderData?.themeColor || '#fbbf24', boxShadow: `0 0 10px ${orderData?.themeColor || '#fbbf24'}` }}></span>
              {passData?.totalLimit} Movies
            </span>
          </div>
        </div>

        {error && (
          <div style={{ color: '#fca5a5', marginBottom: '1.5rem', padding: '1rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span>⚠️</span> {error}
          </div>
        )}

        <button 
          onClick={handleRenew} 
          disabled={processing}
          style={{ 
            width: '100%', 
            padding: '1.25rem', 
            background: processing ? 'rgba(255,255,255,0.1)' : `linear-gradient(135deg, ${orderData?.themeColor || '#fbbf24'} 0%, #d97706 100%)`, 
            color: processing ? '#9ca3af' : '#000000', 
            borderRadius: '16px', 
            fontWeight: '800', 
            fontSize: '1.1rem', 
            cursor: processing ? 'not-allowed' : 'pointer', 
            border: 'none',
            boxShadow: processing ? 'none' : `0 10px 20px -5px ${orderData?.themeColor || '#fbbf24'}66`,
            transition: 'all 0.2s ease',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.75rem'
          }}
          onMouseOver={(e) => !processing && (e.currentTarget.style.transform = 'translateY(-2px)')}
          onMouseOut={(e) => !processing && (e.currentTarget.style.transform = 'translateY(0)')}
        >
          {processing ? (
            <>
              <div style={{ width: '20px', height: '20px', border: '3px solid rgba(255,255,255,0.2)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              Connecting...
            </>
          ) : (
            <>
              Pay & Reactivate
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
            </>
          )}
        </button>
        
        <div style={{ textAlign: 'center', marginTop: '1.5rem', opacity: 0.5, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
          Secured by Razorpay
        </div>
      </div>
    </main>
  );
}
