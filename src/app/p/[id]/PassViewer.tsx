'use client';

import { useRef, useState, useEffect } from 'react';


export default function PassViewer({ pass }: { pass: Record<string, any> }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [error, setError] = useState('');
  const [isFlipped, setIsFlipped] = useState(false);

  // Expiration Logic
  let expiresAt = pass.expiresAt ? new Date(pass.expiresAt) : null;
  if (!expiresAt && pass.createdAt) {
    expiresAt = new Date(pass.createdAt);
    expiresAt.setDate(expiresAt.getDate() + 30);
  }
  
  const isExpired = expiresAt ? expiresAt < new Date() : false;
  const daysUntilExpiration = expiresAt ? Math.ceil((expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 999;
  const needsRenewal = isExpired || daysUntilExpiration <= 5;

  // Extract theme from cinema
  const themeColor = pass.cinema?.themeColor || '#fbbf24';
  const isLight = pass.cinema?.themeStyle === 'LIGHT';
  const themeStyles = {
    '--primary-color': themeColor,
    '--bg-color': isLight ? '#f3f4f6' : '#0a0a0a',
    '--text-color': isLight ? '#111827' : '#ffffff',
    '--card-bg': isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.05)',
  } as React.CSSProperties;

  const displayLogoUrl = pass.cinema?.customLogoUrl || null;

  const handleDownload = async () => {
    try {
      setDownloading(true);
      
      const canvas = document.createElement('canvas');
      canvas.width = 1300;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get 2d context');

      // 1. Background (dark slate gradient)
      const grad = ctx.createLinearGradient(0, 0, 1300, 760);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1300, 760);

      // 2. Yellow Border
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 1296, 756);

      // 3. Load Fonts if possible, else fallback to standard sans-serif
      ctx.textBaseline = 'top';

      // 4. Draw Logo
      const logoUrl = displayLogoUrl || '/fusion-logo-transparent.png';
      try {
        const logo = new Image();
        logo.crossOrigin = 'anonymous';
        logo.src = logoUrl.startsWith('/') ? window.location.origin + logoUrl : logoUrl;
        await new Promise((resolve, reject) => {
          logo.onload = resolve;
          logo.onerror = reject;
        });
        
        // Calculate aspect ratio
        const aspect = logo.width / logo.height;
        const drawHeight = 100;
        const drawWidth = drawHeight * aspect;
        ctx.drawImage(logo, 1300 - 60 - drawWidth, 60, drawWidth, drawHeight);
      } catch (e) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 40px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('VIP CINEMAS', 1300 - 60, 80);
      }

      // 5. Pass Holder Name (Top Left)
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '600 24px sans-serif';
      ctx.fillText('PASS HOLDER', 60, 60);

      ctx.fillStyle = '#e5e7eb';
      ctx.font = '800 60px sans-serif';
      ctx.fillText(pass.name.toUpperCase(), 60, 100);

      // 6. QR Code (Bottom Left)
      try {
        const qr = new Image();
        qr.crossOrigin = 'anonymous';
        qr.src = pass.qrCodeUrl;
        await new Promise((resolve, reject) => {
          qr.onload = resolve;
          qr.onerror = reject;
        });
        
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(60, 760 - 60 - 260, 260, 260);
        ctx.drawImage(qr, 70, 760 - 50 - 260, 240, 240);
      } catch (e) {
        console.warn('QR failed to load on canvas', e);
      }

      // 7. VIP Pass Text (Bottom Center)
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.font = '700 28px sans-serif';
      ctx.fillText('EXCLUSIVE VIP PASS', 1300 / 2, 760 - 100);

      // 8. Allowance (Bottom Right)
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '600 24px sans-serif';
      ctx.fillText('ALLOWANCE', 1300 - 60, 760 - 60 - 160);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 120px sans-serif';
      ctx.fillText(pass.totalLimit.toString(), 1300 - 190, 760 - 60 - 130);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px sans-serif';
      ctx.fillText('MOVIES', 1300 - 60, 760 - 60 - 65);
      
      ctx.fillStyle = '#9ca3af';
      ctx.font = '600 20px sans-serif';
      ctx.fillText('PER MONTH', 1300 - 60, 760 - 60 - 25);

      const dataUrl = canvas.toDataURL('image/png', 1.0);
      
      const link = document.createElement('a');
      link.download = `Fusion_VIP_Pass_${pass.name.replace(/\s+/g, '_')}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate image natively:', err);
      alert('Failed to download the card. Please try taking a screenshot!');
    } finally {
      setDownloading(false);
    }
  };

  const loadRazorpay = () => new Promise((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  const handleRenew = async () => {
    setRenewing(true);
    setError('');
    try {
      const isLoaded = await loadRazorpay();
      if (!isLoaded) throw new Error('Razorpay SDK failed to load');

      // 1. Create Renewal Order
      const res = await fetch(`/api/pass/${pass.id}/renew`, { method: 'POST' });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initiate renewal');
      }

      // If mock mode was returned by backend
      if (data.id && data.id.startsWith('order_mock_')) {
        await finalizeRenewal(data.id, 'pay_mock_' + Math.random().toString(36).substring(7), 'mock_sig');
        return;
      }

      // 2. Launch Razorpay Checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
        amount: data.order.amount,
        currency: data.order.currency,
        name: data.cinemaName,
        description: 'Monthly Pass Renewal',
        order_id: data.order.id,
        handler: async function (response: any) {
          await finalizeRenewal(response.razorpay_order_id, response.razorpay_payment_id, response.razorpay_signature);
        },
        prefill: {
          name: pass.name,
          email: pass.email,
          contact: pass.phone
        },
        theme: {
          color: data.themeColor
        }
      };

      if (!(window as any).Razorpay) {
        throw new Error('Razorpay SDK failed to load');
      }

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        setError(response.error.description || 'Payment failed');
        setRenewing(false);
      });
      rzp.open();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Renewal request failed');
      setRenewing(false);
    }
  };

  const finalizeRenewal = async (orderId: string, paymentId: string, signature: string) => {
    try {
      const verifyRes = await fetch(`/api/pass/${pass.id}/renew-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error || 'Verification failed');
      
      alert('Pass Renewed Successfully!');
      window.location.reload(); // Refresh to show new expiration
    } catch (err: any) {
      setError(err.message || 'Verification error');
      setRenewing(false);
    }
  };

  const handleNativeShare = async () => {
    const shareData = {
      title: 'My VIP Cinema Pass',
      text: `Hey! Check out my VIP Monthly Pass for ${pass.cinema?.name || 'Fusion Cinemas'}`,
      url: window.location.href
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        alert('Sharing is not supported on this browser. You can copy the URL directly!');
      }
    } catch (err) {
      console.log('Error sharing:', err);
    }
  };


  const [isMobile, setIsMobile] = useState(false);
  const [mobileScale, setMobileScale] = useState(1);

  // Check window width on mount and resize
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      // If portrait screen (height > width) and less than desktop breakpoint
      if (width < 680 && height > width) {
        setIsMobile(true);
        // Card will be rotated 90deg, so its visual footprint is 380px wide.
        // We only scale to fit the screen width, allowing the user to scroll vertically if needed.
        const availableWidth = width - 50; // Add 25px padding on each side so edges are clearly visible
        const scale = Math.min(1.0, availableWidth / 380); // Cap scale at 1.0 so it doesn't get overly huge
        setMobileScale(scale);
      } else {
        setIsMobile(false);
        const availableWidth = width - 40;
        setMobileScale(Math.min(1, availableWidth / 650));
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="container" style={{ ...themeStyles, backgroundColor: '#020617', color: 'var(--text-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '2rem 1rem' }}>
      
      

      <p style={{ color: '#9ca3af', marginBottom: '1.5rem', fontWeight: 'bold', letterSpacing: '1px', textTransform: 'uppercase', fontSize: '0.8rem' }}>
        Tap the card to flip
      </p>
      
      {/* Outer wrapper for the Flip Card (DOM footprint for layout) */}
      <div style={{ 
          position: 'relative',
          width: isMobile ? `${380 * mobileScale}px` : `${650 * mobileScale}px`,
          height: isMobile ? `${650 * mobileScale}px` : `${380 * mobileScale}px`,
          marginBottom: '3rem'
      }}>
        
        {/* Intermediate Scaler (Prevents Chromium GPU Stack Buffer Overrun) */}
        <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: isMobile ? '380px' : '650px',
            height: isMobile ? '650px' : '380px',
            transform: `scale(${mobileScale})`,
            transformOrigin: 'top left',
            perspective: '2500px'
        }}>

          {/* INNER 3D CONTAINER */}
          <div 
            onClick={() => setIsFlipped(!isFlipped)}
            style={{ 
              width: '650px', 
              height: '380px', 
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: isMobile 
                ? `translate(-50%, -50%) rotate(90deg) rotateY(${isFlipped ? 180 : 0}deg)` 
                : `translate(-50%, -50%) rotateY(${isFlipped ? 180 : 0}deg)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.1)',
              cursor: 'pointer'
          }}>

          {/* FRONT OF THE CARD */}
          <div style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: 'linear-gradient(135deg, #0f172a 0%, #020617 100%)',
            borderRadius: '24px',
            overflow: 'hidden',
            display: 'flex',
            color: 'white',
            fontFamily: "'Inter', sans-serif",
            boxShadow: isFlipped ? 'none' : '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(251, 191, 36, 0.4), inset 0 2px 20px rgba(255,255,255,0.05)'
          }}>
            {/* Premium Gold Glow Accent */}
            <div style={{ position: 'absolute', top: '-30%', right: '-20%', width: '80%', height: '160%', background: 'radial-gradient(ellipse at right center, rgba(251, 191, 36, 0.12) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }}></div>

            {/* EXPIRED WATERMARK */}
            {isExpired && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 10, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <div style={{ border: '4px solid #ef4444', color: '#ef4444', padding: '1rem 2rem', transform: 'rotate(-15deg)', fontSize: '3rem', fontWeight: '900', letterSpacing: '8px', borderRadius: '12px', boxShadow: 'inset 0 0 10px rgba(239, 68, 68, 0.5), 0 0 10px rgba(239, 68, 68, 0.5)' }}>
                  EXPIRED
                </div>
              </div>
            )}

            <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', padding: '2.5rem' }}>
              
              {/* TOP ROW: Name (Left) and Branding (Right) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.8rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                    Pass Holder
                  </span>
                  <span style={{ 
                    fontSize: '1.8rem', 
                    fontWeight: '800', 
                    letterSpacing: '4px', 
                    color: '#e5e7eb',
                    textTransform: 'uppercase',
                    textShadow: '2px 2px 4px rgba(0,0,0,0.8), -1px -1px 1px rgba(255,255,255,0.1)'
                  }}>
                    {pass.name}
                  </span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right' }}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.4rem' }}>
                    {displayLogoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={displayLogoUrl} alt="Fusion Cinemas Logo" style={{ height: '55px', objectFit: 'contain' }} />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src="/fusion-logo-transparent.png" alt="Fusion Cinemas Logo" style={{ height: '75px', objectFit: 'contain' }} />
                    )}
                  </div>
                </div>
              </div>

              {/* BOTTOM ROW: QR Code (Left) and Allowance (Right) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', width: '100%' }}>
                <div style={{ 
                  background: '#ffffff', 
                  padding: '0.5rem', 
                  borderRadius: '16px', 
                  display: 'inline-block',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.8), 0 0 0 1px rgba(251, 191, 36, 0.4)'
                }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '140px', height: '140px', display: 'block' }} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '0 1.5rem', paddingBottom: '0.5rem' }}>
                  <h3 style={{ margin: 0, fontSize: '0.75rem', letterSpacing: '5px', fontWeight: '700', color: '#fbbf24', textTransform: 'uppercase', textAlign: 'center', textShadow: '0 2px 6px rgba(0,0,0,0.8)' }}>
                    Exclusive VIP PASS
                  </h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: '0.65rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                    Allowance
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ 
                      fontSize: '2rem', 
                      fontWeight: '900', 
                      lineHeight: '1',
                      background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}>
                      {pass.totalLimit}
                    </span>
                    <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#ffffff', letterSpacing: '1px', lineHeight: '1.2' }}>
                      MOVIES<br/><span style={{fontSize: '0.65rem', color: '#9ca3af'}}>PER MONTH</span>
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* BACK OF THE CARD */}
          <div style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: 'linear-gradient(135deg, #0f172a 0%, #020617 100%)',
            borderRadius: '24px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            color: 'white',
            fontFamily: "'Inter', sans-serif",
            boxShadow: isFlipped ? '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(251, 191, 36, 0.4), inset 0 2px 20px rgba(255,255,255,0.05)' : 'none'
          }}>
            {/* Premium Gold Glow Accent */}
            <div style={{ position: 'absolute', top: '-30%', left: '-20%', width: '80%', height: '160%', background: 'radial-gradient(ellipse at left center, rgba(251, 191, 36, 0.08) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }}></div>

            {/* EXPIRED WATERMARK */}
            {isExpired && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 10, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <div style={{ border: '4px solid #ef4444', color: '#ef4444', padding: '1rem 2rem', transform: 'rotate(-15deg)', fontSize: '3rem', fontWeight: '900', letterSpacing: '8px', borderRadius: '12px', boxShadow: 'inset 0 0 10px rgba(239, 68, 68, 0.5), 0 0 10px rgba(239, 68, 68, 0.5)' }}>
                  EXPIRED
                </div>
              </div>
            )}

            {/* Signature Strip */}
            <div style={{ width: '100%', padding: '0 2.5rem', marginTop: '2.5rem', display: 'flex', position: 'relative', zIndex: 1 }}>
              <div style={{ flex: 1, height: '35px', background: 'repeating-linear-gradient(45deg, #fff, #fff 10px, #f8fafc 10px, #f8fafc 20px)', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 1rem', color: '#0f172a', boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.6)' }}>
                <span style={{ fontSize: '1.3rem', fontFamily: "'Brush Script MT', 'Dancing Script', cursive, sans-serif", fontStyle: 'italic' }}>
                  {pass.name}
                </span>
                <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 'bold', letterSpacing: '1px', color: '#475569' }}>
                  ID: {pass.id.split('-')[0].toUpperCase()}
                </span>
              </div>
            </div>

            <div style={{ padding: '1.5rem 2.5rem 2rem 2.5rem', flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'hidden', position: 'relative', zIndex: 1 }}>
              
              <div style={{ display: 'flex', gap: '2rem', height: '100%' }}>
                
                {/* Left Column: Tickets & History */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  
                  {/* Tickets Remaining Progress */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.7rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: '600' }}>Tickets Left</span>
                      <span style={{ fontSize: '1.2rem', fontWeight: '900', color: pass.usesLeft > 0 ? '#fbbf24' : '#ef4444' }}>{pass.usesLeft} <span style={{fontSize: '0.8rem', color: '#6b7280'}}>/ {pass.totalLimit}</span></span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, Math.max(0, (pass.usesLeft / pass.totalLimit) * 100))}%`, height: '100%', background: pass.usesLeft > 0 ? 'linear-gradient(90deg, #d97706, #fbbf24)' : '#ef4444', borderRadius: '3px', transition: 'width 0.5s ease-out' }}></div>
                    </div>
                    {expiresAt && (
                      <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        <span>Valid Thru</span>
                        <span style={{ color: isExpired ? '#ef4444' : '#9ca3af' }}>{expiresAt.toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
                      </div>
                    )}
                  </div>

                  {/* Usage History (Compact) */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.25rem' }}>Recent Activity</span>
                    
                    {(!pass.usageLogs || pass.usageLogs.length === 0) ? (
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ fontSize: '0.7rem', color: '#4b5563', fontStyle: 'italic' }}>No activity recorded</span>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '80px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                        {pass.usageLogs.slice(0, 3).map((log: any) => (
                          <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                            <span style={{ color: '#e5e7eb', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '120px' }}>{log.movieName || 'Movie Scan'}</span>
                            <span style={{ color: '#9ca3af', fontFamily: 'monospace' }}>{new Date(log.usedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                          </div>
                        ))}
                        {pass.usageLogs.length > 3 && (
                          <div style={{ fontSize: '0.6rem', color: '#6b7280', textAlign: 'center', marginTop: '0.2rem' }}>+ {pass.usageLogs.length - 3} more</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Terms */}
                <div style={{ flex: 1, borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '2rem', display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.75rem' }}>Terms & Conditions</span>
                  <ul style={{ fontSize: '0.55rem', color: '#9ca3af', lineHeight: '1.6', margin: 0, padding: 0, listStyleType: 'none', display: 'flex', flexDirection: 'column', gap: '0.4rem', textAlign: 'justify' }}>
                    <li><strong style={{color:'#cbd5e1'}}>1. Non-Transferable:</strong> Valid only for the named Pass Holder. Must present matching Photo ID.</li>
                    <li><strong style={{color:'#cbd5e1'}}>2. Screening Limits:</strong> Valid for regular 2D screenings. IMAX/3D requires upgrade fee.</li>
                    <li><strong style={{color:'#cbd5e1'}}>3. Expiration:</strong> Unused tickets expire strictly at the end of the 30-day cycle.</li>
                    <li><strong style={{color:'#cbd5e1'}}>4. Revocation:</strong> Management reserves the right to revoke pass for misuse without refund.</li>
                  </ul>
                  
                  <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', opacity: 0.5 }}>
                    {displayLogoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={displayLogoUrl} alt="Logo" style={{ height: '25px', objectFit: 'contain', filter: 'grayscale(100%) brightness(200%)' }} />
                    ) : (
                      <span style={{ fontSize: '0.7rem', fontWeight: '800', letterSpacing: '1px' }}>FUSION</span>
                    )}
                    <span style={{ fontSize: '0.45rem', letterSpacing: '1px', marginTop: '0.2rem' }}>ISSUED BY {(pass.cinema?.name || 'FUSION CINEMAS').toUpperCase()}</span>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
      </div>

      {error && <div style={{ color: '#ef4444', marginBottom: '1rem', fontWeight: 'bold' }}>{error}</div>}

      {/* Action Buttons (Outside Card) */}
      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '650px', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {needsRenewal ? (
          <button className="btn" onClick={handleRenew} disabled={renewing} style={{ flex: '1 1 100%', padding: '1rem', fontSize: '1.1rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff', borderRadius: '16px', fontWeight: '900', border: 'none',  textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.5rem' }}>
            {renewing ? 'Processing...' : '🔄 Renew Pass for Next Month'}
          </button>
        ) : null}
        
        <button className="btn" onClick={handleDownload} disabled={downloading || isExpired} style={{ flex: '1 1 250px', padding: '1rem', fontSize: '1rem', background: isExpired ? '#374151' : 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: isExpired ? '#9ca3af' : '#000', borderRadius: '16px', fontWeight: '800', border: 'none', boxShadow: isExpired ? 'none' : '0 4px 15px rgba(217, 119, 6, 0.4)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          {downloading ? 'Generating...' : '↓ Save Pass to Phone'}
        </button>
        <button className="btn" onClick={handleNativeShare} style={{ flex: '1 1 250px', padding: '1rem', fontSize: '1rem', background: 'rgba(255,255,255,0.05)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>
          🔗 Share VIP Link
        </button>
      </div>
      
    </div>
  );
}
