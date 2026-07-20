'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

const AmbientLights = () => (
  <>
    <div className="renew-style-31" />
    <div className="renew-style-32" />
  </>
);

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

  if (loading) {
    return (
      <main className="renew-bg">
        <div className="renew-glass-card renew-style-1">
          <div className="renew-style-33" />
          <p className="renew-style-2">Initializing Secure Checkout...</p>
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </div>
      </main>
    );
  }

  if (error && !passData) {
    return (
      <main className="renew-bg">
        <div className="renew-glass-card renew-style-3">
          <div className="renew-style-4">⚠️</div>
          <h2 className="renew-style-5">Connection Failed</h2>
          <p className="renew-style-6">{error}</p>
        </div>
      </main>
    );
  }

  if (success) {
    return (
      <main className="renew-bg">
        <AmbientLights />
        <div className="renew-glass-card renew-style-7">
          <div className="renew-style-8">🎉</div>
          <h1 className="renew-style-9">Renewal Successful!</h1>
          <p className="renew-style-10">Your digital card has been permanently extended and reloaded with new tickets!</p>
          <div className="renew-style-11">
            <div className="renew-style-34" />
            <span className="renew-style-12">Redirecting to your wallet...</span>
          </div>
        </div>
        <style>{`@keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }`}</style>
      </main>
    );
  }

  return (
    <main className="renew-bg">
      <AmbientLights />
      
      <div className="renew-glass-card">
        
        <div className="renew-style-13" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/fusion-logo-transparent.png" alt="Cinema Logo" style={{ height: '70px', marginBottom: '1rem', objectFit: 'contain' }} />
          <h1 className="renew-style-16" style={{ fontSize: '1.8rem', marginBottom: '0.2rem' }}>
            {orderData?.cinemaName ? `${orderData.cinemaName} Renewal` : 'VIP Renewal'}
          </h1>
          <p className="renew-style-17">Reactivate your permanent digital card.</p>
        </div>

        <div className="renew-style-18">
          <div className="renew-style-19">
            <span className="renew-style-20">Cardholder</span>
            <span className="renew-style-21">{passData?.name}</span>
          </div>
          <div className="renew-style-22">
            <span className="renew-style-23">Validity Extension</span>
            <span className="renew-style-24">+ 30 Days</span>
          </div>
          <div className="renew-style-25">
            <span className="renew-style-26">Tickets Reloaded</span>
            <span className="renew-style-27">
              <span className="renew-style-28"></span>
              {passData?.totalLimit} Movies
            </span>
          </div>
        </div>

        {error && (
          <div className="renew-style-29">
            <span>⚠️</span> {error}
          </div>
        )}

        <button 
          onClick={handleRenew} 
          disabled={processing}
          style={{ 
            width: '100%', 
            padding: '1.25rem', 
            background: processing ? 'rgba(255,255,255,0.1)' : `linear-gradient(135deg, #fbbf24 0%, #d97706 100%)`, 
            color: processing ? '#9ca3af' : '#000000', 
            borderRadius: '16px', 
            fontWeight: '800', 
            fontSize: '1.1rem', 
            cursor: processing ? 'not-allowed' : 'pointer', 
            border: 'none',
            boxShadow: processing ? 'none' : `0 10px 20px -5px #fbbf2466`,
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
              <div className="renew-style-35" />
              Connecting...
            </>
          ) : (
            <>
              Pay & Reactivate
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
            </>
          )}
        </button>

        <button 
          onClick={() => router.push(`/p/${id}`)}
          disabled={processing}
          style={{ 
            width: '100%', 
            padding: '1rem', 
            background: 'transparent',
            color: '#9ca3af', 
            borderRadius: '12px', 
            fontWeight: '600', 
            fontSize: '1rem', 
            cursor: processing ? 'not-allowed' : 'pointer', 
            border: '1px solid rgba(255,255,255,0.1)',
            transition: 'all 0.2s ease',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: '0.75rem'
          }}
          onMouseOver={(e) => !processing && (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
          onMouseOut={(e) => !processing && (e.currentTarget.style.background = 'transparent')}
        >
          ← Cancel and Return
        </button>
        
        
        <div className="renew-style-30">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
          Secured by Razorpay
        </div>
      </div>
    </main>
  );
}
