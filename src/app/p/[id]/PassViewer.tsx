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

      // 1. Background (dark matte black, rounded corners)
      ctx.fillStyle = '#0a0a0c';
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(0, 0, 1300, 760, 48); // 48px radius for high-res
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.lineWidth = 4;
        ctx.stroke();
        // Clip to rounded rectangle for inner contents
        ctx.clip();
      } else {
        ctx.fillRect(0, 0, 1300, 760);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, 1296, 756);
      }

      ctx.textBaseline = 'top';

      // 2. Logo and Header (Top Left)
      const logoUrl = displayLogoUrl || '/fusion-logo-transparent.png';
      let logoRightEdge = 250;
      try {
        const logo = new Image();
        logo.crossOrigin = 'anonymous';
        logo.src = logoUrl.startsWith('/') ? window.location.origin + logoUrl : logoUrl;
        await new Promise((resolve, reject) => {
          logo.onload = resolve;
          logo.onerror = reject;
        });
        
        const aspect = logo.width / logo.height;
        const drawHeight = 120;
        const drawWidth = drawHeight * aspect;
        ctx.drawImage(logo, 80, 80, drawWidth, drawHeight);
        logoRightEdge = 80 + drawWidth + 40;
      } catch (e) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 50px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('VIP CINEMAS', 80, 100);
        logoRightEdge = 80 + 350 + 40;
      }

      // Header Text next to Logo
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 45px sans-serif';
      ctx.fillText('MONTHLY PASS', logoRightEdge, 90);
      
      ctx.fillStyle = '#9ca3af';
      ctx.font = '600 24px sans-serif';
      ctx.fillText('EXCLUSIVE VIP PASS', logoRightEdge, 145);

      // 3. Big Allowance Number (Center Left)
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 160px sans-serif';
      ctx.fillText(pass.totalLimit.toString(), 80, 320);

      // Measure the width of the number to place the text next to it
      const numberWidth = ctx.measureText(pass.totalLimit.toString()).width;
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 50px sans-serif';
      ctx.fillText('MOVIES', 80 + numberWidth + 40, 345);
      
      ctx.fillStyle = '#9ca3af';
      ctx.font = '600 30px sans-serif';
      ctx.fillText('PER MONTH', 80 + numberWidth + 40, 405);

      // 4. Valid Thru (Bottom Left)
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 24px sans-serif';
      ctx.fillText('VALID THRU', 80, 580);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 45px sans-serif';
      const validText = expiresAt ? expiresAt.toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: '2-digit' }) : 'N/A';
      ctx.fillText(validText, 80, 620);

      // Vertical Divider
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(800, 80, 2, 600);

      // 5. Pass Holder Name (Top Right)
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '600 24px sans-serif';
      ctx.fillText('PASS HOLDER', 1300 - 80, 80);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 70px sans-serif';
      ctx.fillText(pass.name.toUpperCase(), 1300 - 80, 115, 400); // 400px max width

      // 6. ID Badge (Top Right under Name)
      ctx.fillStyle = '#fbbf24';
      if (ctx.roundRect) {
         ctx.beginPath();
         ctx.roundRect(1300 - 80 - 250, 210, 250, 60, 16);
         ctx.fill();
      } else {
         ctx.fillRect(1300 - 80 - 250, 210, 250, 60);
      }
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.font = '800 30px sans-serif';
      ctx.fillText(`ID: ${pass.id.split('-')[0].toUpperCase()}`, 1300 - 80 - 125, 225);

      // 7. QR Code (Bottom Right)
      try {
        const qr = new Image();
        qr.crossOrigin = 'anonymous';
        qr.src = pass.qrCodeUrl;
        await new Promise((resolve, reject) => {
          qr.onload = resolve;
          qr.onerror = reject;
        });
        
        ctx.fillStyle = '#ffffff';
        const qrSize = 340;
        const qrX = 1300 - 80 - qrSize;
        const qrY = 760 - 80 - qrSize;
        
        if (ctx.roundRect) {
           ctx.beginPath();
           ctx.roundRect(qrX, qrY, qrSize, qrSize, 32);
           ctx.fill();
        } else {
           ctx.fillRect(qrX, qrY, qrSize, qrSize);
        }
        ctx.drawImage(qr, qrX + 25, qrY + 25, qrSize - 50, qrSize - 50);
      } catch (e) {
        console.warn('QR failed to load on canvas', e);
      }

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
        // eslint-disable-next-line react-hooks/purity
        await finalizeRenewal(data.id, 'pay_mock_' + Date.now().toString(), 'mock_sig');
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
              background: '#0a0a0c', // Dark matte black
              borderRadius: '24px',
              border: '1px solid rgba(251, 191, 36, 0.4)',
              boxShadow: isFlipped ? 'none' : '0 20px 40px -10px rgba(0,0,0,0.8)',
              overflow: 'hidden',
              display: 'flex',
              color: 'white',
              fontFamily: "'Inter', sans-serif",
              padding: '2rem'
            }}>
              {/* Left Column */}
              <div style={{ flex: '1.8', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingRight: '2rem' }}>
                
                {/* Header (Logo + Text) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  {displayLogoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={displayLogoUrl} alt="Logo" style={{ height: '70px', objectFit: 'contain' }} />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src="/fusion-logo-transparent.png" alt="Logo" style={{ height: '70px', objectFit: 'contain' }} />
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ color: '#fbbf24', fontSize: '1.2rem', fontWeight: '800', letterSpacing: '2px', lineHeight: '1.1' }}>MONTHLY PASS</span>
                    <span style={{ color: '#9ca3af', fontSize: '0.7rem', fontWeight: '600', letterSpacing: '1px' }}>EXCLUSIVE VIP PASS</span>
                  </div>
                </div>

                {/* Center (Big 4 + Text) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem' }}>
                  <span style={{ color: '#fbbf24', fontSize: '6rem', fontWeight: '900', lineHeight: '1', textShadow: '0 4px 15px rgba(251,191,36,0.3)' }}>
                    {pass.totalLimit}
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '1.4rem', fontWeight: '800', letterSpacing: '1px' }}>MOVIES</span>
                    <span style={{ fontSize: '1rem', color: '#9ca3af', fontWeight: '500' }}>PER MONTH</span>
                  </div>
                </div>

                {/* Footer (Valid Thru) */}
                <div style={{ display: 'flex', flexDirection: 'column', marginTop: '1rem' }}>
                  <span style={{ color: '#fbbf24', fontSize: '0.65rem', fontWeight: '700', letterSpacing: '1px' }}>VALID THRU</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: '600', letterSpacing: '1px' }}>
                    {expiresAt ? expiresAt.toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: '2-digit' }) : 'N/A'}
                  </span>
                </div>

              </div>

              {/* Vertical Divider */}
              <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)', margin: '0.5rem 0' }}></div>

              {/* Right Column */}
              <div style={{ flex: '1', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingLeft: '2rem' }}>
                
                {/* Header (Pass Holder) */}
                <div style={{ display: 'flex', flexDirection: 'column', marginTop: '0.5rem' }}>
                  <span style={{ color: '#9ca3af', fontSize: '0.65rem', fontWeight: '600', letterSpacing: '1px', marginBottom: '0.3rem' }}>PASS HOLDER</span>
                  <span style={{ fontSize: '1.6rem', fontWeight: '800', lineHeight: '1.2', textTransform: 'uppercase', wordBreak: 'break-word' }}>
                    {pass.name}
                  </span>
                </div>

                {/* Footer (ID Badge) */}
                <div style={{ background: '#fbbf24', color: '#000', padding: '0.5rem 1rem', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', marginTop: '1rem', fontWeight: '800', letterSpacing: '1px', fontSize: '0.9rem' }}>
                  ID: {pass.id.split('-')[0].toUpperCase()}
                </div>

              </div>
            </div>

            {/* NEW BACK OF THE CARD */}
            <div style={{
              position: 'absolute',
              inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              background: '#0a0a0c',
              borderRadius: '24px',
              border: '1px solid rgba(251, 191, 36, 0.4)',
              boxShadow: isFlipped ? '0 20px 40px -10px rgba(0,0,0,0.8)' : 'none',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              color: 'white',
              fontFamily: "'Inter', sans-serif",
              padding: '1.5rem 2rem'
            }}>
              {/* Tap to flip hint */}
              <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.6rem', fontWeight: '600', letterSpacing: '2px', marginBottom: '1rem' }}>
                TAP THE CARD TO FLIP
              </div>

              {/* Main Content Area */}
              <div style={{ display: 'flex', flex: 1, gap: '2rem' }}>
                
                {/* Left: QR Code */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ background: '#fff', padding: '0.5rem', borderRadius: '12px' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '120px', height: '120px', display: 'block' }} />
                  </div>
                </div>

                {/* Middle: Details */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  
                  {/* Tickets Left */}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.3rem' }}>
                      <span style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: '600', letterSpacing: '1px' }}>TICKETS LEFT</span>
                      <span style={{ fontSize: '0.9rem', color: '#fbbf24', fontWeight: '700' }}>{pass.usesLeft} / {pass.totalLimit}</span>
                    </div>
                    <div style={{ height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min(100, Math.max(0, (pass.usesLeft / pass.totalLimit) * 100))}%`, background: '#fbbf24', borderRadius: '2px' }}></div>
                    </div>
                  </div>

                  {/* Valid Thru */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: '600', letterSpacing: '1px' }}>VALID THRU</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>
                      {expiresAt ? expiresAt.toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: '2-digit' }) : 'N/A'}
                    </span>
                  </div>

                  <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)' }}></div>

                  {/* Recent Activity */}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: '600', letterSpacing: '1px', marginBottom: '0.3rem' }}>RECENT ACTIVITY</span>
                    {(!pass.usageLogs || pass.usageLogs.length === 0) ? (
                      <span style={{ fontSize: '0.7rem', color: '#9ca3af' }}>No activity recorded</span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                        {pass.usageLogs.slice(0, 2).map((log: any) => (
                          <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#e5e7eb' }}>
                            <span>{log.movieName || 'Movie Scan'}</span>
                            <span style={{ color: '#9ca3af' }}>{new Date(log.usedAt).toLocaleDateString()}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Vertical Signature */}
                <div style={{ width: '30px', display: 'flex', justifyContent: 'center', alignItems: 'center', borderLeft: '1px solid rgba(255,255,255,0.1)' }}>
                  <span style={{ 
                    fontFamily: "'Inter', sans-serif", 
                    fontSize: '1rem', 
                    fontWeight: '700',
                    color: '#9ca3af',
                    whiteSpace: 'nowrap',
                    letterSpacing: '2px',
                    transform: 'rotate(-90deg)', // text reads from bottom to top
                  }}>
                    {pass.name.toUpperCase()}
                  </span>
                </div>

              </div>

              {/* Bottom: Terms */}
              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ fontSize: '0.65rem', color: '#fbbf24', fontWeight: '600', letterSpacing: '1px', marginBottom: '0.4rem', display: 'block' }}>TERMS & CONDITIONS</span>
                <ul style={{ margin: 0, padding: 0, listStyleType: 'none', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem', fontSize: '0.5rem', color: '#9ca3af', lineHeight: '1.4' }}>
                  <li><strong style={{color:'#fff'}}>1.</strong> One booking per screening.</li>
                  <li><strong style={{color:'#fff'}}>2.</strong> Non-transferable and non-refundable.</li>
                  <li><strong style={{color:'#fff'}}>3.</strong> Fusion Cinemas reserves the right to revoke misuse without refund.</li>
                  <li><strong style={{color:'#fff'}}>4.</strong> Unused movie credits expire at month-end and do not roll over.</li>
                </ul>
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
