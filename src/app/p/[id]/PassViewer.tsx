'use client';

import { useRef, useState, useEffect, useCallback } from 'react';


export default function PassViewer({ pass }: { pass: Record<string, any> }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isFlipped, setIsFlipped] = useState(false);
  const [qrZoomed, setQrZoomed] = useState(false);
  // Live pass data — overrides the server-rendered snapshot when re-fetched
  const [livePass, setLivePass] = useState<Record<string, any> | null>(null);

  // Always use live data if available, otherwise fall back to the initial server-rendered data
  const currentPass = livePass || pass;

  // Expiration Logic (computed from live data)
  let expiresAt = currentPass.expiresAt ? new Date(currentPass.expiresAt) : null;
  if (!expiresAt && currentPass.createdAt) {
    expiresAt = new Date(currentPass.createdAt);
    expiresAt.setDate(expiresAt.getDate() + (currentPass.validityDays ?? pass.validityDays ?? 30));
  }
  
  const isExpired = expiresAt ? expiresAt < new Date() : false;
  const daysUntilExpiration = expiresAt ? Math.ceil((expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 999;
  const needsRenewal = isExpired || currentPass.usesLeft <= 0;

  // Silently re-fetch the latest pass data from the server
  const fetchLivePass = useCallback(async () => {
    try {
      const res = await fetch(`/api/pass/${pass.id}/live`);
      if (res.ok) {
        const data = await res.json();
        if (data.pass) setLivePass({ ...data.pass, validityDays: pass.validityDays });
      }
    } catch {
      // Silently ignore network errors
    }
  }, [pass.id, pass.validityDays]);

  // Re-fetch when tab becomes visible again or on mount
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchLivePass();
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    const timer = setTimeout(() => {
      fetchLivePass();
    }, 0);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchLivePass]);

  const handleResendEmail = async () => {
    try {
      setResending(true);
      setError('');
      setSuccess('');
      
      const res = await fetch(`/api/pass/${pass.id}/resend`, { method: 'POST' });
      const data = await res.json();
      
      if (res.ok) {
        setSuccess('Email sent successfully!');
      } else {
        setError(data.error || 'Failed to send email');
      }
    } catch (err: any) {
      setError('Connection error. Please try again.');
    }
    setResending(false);
  };

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [success]);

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
      const logoUrl = '/fusion-logo-transparent.png';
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
      
      const validText = expiresAt ? `${String(expiresAt.getDate()).padStart(2, '0')}/${String(expiresAt.getMonth() + 1).padStart(2, '0')}/${expiresAt.getFullYear()}` : 'N/A';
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
      // Re-fetch live data so the UI reflects the true current state
      // (e.g. if another device already renewed, this will update uses bar)
      fetchLivePass();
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
    <div className="container passviewer-style-1">
      
      

      <p className="passviewer-style-2">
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
              <div className="passviewer-style-3">
                
                {/* Header (Logo + Text) */}
                <div className="passviewer-style-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/fusion-logo-transparent.png" alt="Logo" className="passviewer-style-55" />
                  <div className="passviewer-style-5">
                    <span className="passviewer-style-6">MONTHLY PASS</span>
                    <span className="passviewer-style-7">EXCLUSIVE VIP PASS</span>
                  </div>
                </div>

                {/* Center (Big 4 + Text) */}
                <div className="passviewer-style-8">
                  <span className="passviewer-style-9">
                    {pass.totalLimit}
                  </span>
                  <div className="passviewer-style-10">
                    <span className="passviewer-style-11">MOVIES</span>
                    <span className="passviewer-style-12">PER MONTH</span>
                  </div>
                </div>

                {/* Footer (Valid Thru) */}
                <div className="passviewer-style-13">
                  <span className="passviewer-style-14">VALID THRU</span>
                  <span className="passviewer-style-15">
                    {expiresAt ? expiresAt.toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: '2-digit' }) : 'N/A'}
                  </span>
                </div>

              </div>

              {/* Vertical Divider */}
              <div className="passviewer-style-16"></div>

              {/* Right Column */}
              <div className="passviewer-style-17">
                
                {/* Header (Pass Holder) */}
                <div className="passviewer-style-18">
                  <span className="passviewer-style-19">PASS HOLDER</span>
                  <span className="passviewer-style-20">
                    {pass.name}
                  </span>
                </div>

                {/* Footer (ID Badge) */}
                <div className="passviewer-style-21">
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
              <div className="passviewer-style-22">
                TAP THE CARD TO FLIP
              </div>

              {/* Main Content Area */}
              <div className="passviewer-style-23">
                
                {/* Left: QR Code */}
                <div className="passviewer-style-24">
                  <div 
                    className="passviewer-style-25"
                    onClick={(e) => { e.stopPropagation(); setQrZoomed(true); }}
                    style={{ cursor: 'zoom-in', transition: 'transform 0.2s', position: 'relative' }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    title="Tap to enlarge QR code"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pass.qrCodeUrl} alt="QR Code" className="passviewer-style-56" />
                    
                    {/* Tiny Zoom Icon Hint overlay */}
                    <div style={{ position: 'absolute', bottom: '-8px', right: '-8px', background: '#fbbf24', color: '#000', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', boxShadow: '0 2px 5px rgba(0,0,0,0.5)' }}>
                      🔍
                    </div>
                  </div>
                </div>

                {/* Middle: Details */}
                <div className="passviewer-style-26">
                  
                  {/* Tickets Left */}
                  <div className="passviewer-style-27">
                    <div className="passviewer-style-28">
                      <span className="passviewer-style-29">TICKETS LEFT</span>
                      <span className="passviewer-style-30">{currentPass.usesLeft} / {currentPass.totalLimit}</span>
                    </div>
                    <div className="passviewer-style-31">
                      <div style={{ height: '100%', width: `${Math.min(100, Math.max(0, (currentPass.usesLeft / currentPass.totalLimit) * 100))}%`, background: '#fbbf24', borderRadius: '2px' }}></div>
                    </div>
                  </div>

                  {/* Valid Thru */}
                  <div className="passviewer-style-32">
                    <span className="passviewer-style-33">VALID THRU</span>
                    <span className="passviewer-style-34">
                      {expiresAt ? `${String(expiresAt.getDate()).padStart(2, '0')}/${String(expiresAt.getMonth() + 1).padStart(2, '0')}/${expiresAt.getFullYear()}` : 'N/A'}
                    </span>
                  </div>

                  <div className="passviewer-style-35"></div>

                  {/* Recent Activity */}
                  <div className="passviewer-style-36">
                    <span className="passviewer-style-37">RECENT ACTIVITY</span>
                    {(!currentPass.usageLogs || currentPass.usageLogs.length === 0) ? (
                      <span className="passviewer-style-38">No activity recorded</span>
                    ) : (
                      <div className="passviewer-style-39">
                        {currentPass.usageLogs.slice(0, 2).map((log: any) => {
                          const logD = new Date(log.usedAt);
                          const logStr = !isNaN(logD.getTime()) ? `${String(logD.getDate()).padStart(2, '0')}/${String(logD.getMonth() + 1).padStart(2, '0')}/${logD.getFullYear()}` : 'N/A';
                          return (
                            <div key={log.id} className="passviewer-style-40">
                              <span>{log.movieName || 'Movie Scan'}</span>
                              <span className="passviewer-style-41">{logStr}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Vertical Signature */}
                <div className="passviewer-style-42">
                  <span className="passviewer-style-43">
                    {pass.name.toUpperCase()}
                  </span>
                </div>

              </div>

              {/* Bottom: Terms */}
              <div className="passviewer-style-44">
                <span className="passviewer-style-45">TERMS & CONDITIONS</span>
                <ul className="passviewer-style-46">
                  <li><strong className="passviewer-style-47">1.</strong> Maximum 1 ticket redemption per calendar day.</li>
                  <li><strong className="passviewer-style-48">2.</strong> Non-transferable and non-refundable.</li>
                  <li><strong className="passviewer-style-49">3.</strong> Fusion Cinemas reserves the right to revoke misuse without refund.</li>
                  <li><strong className="passviewer-style-50">4.</strong> Unused movie credits expire at month-end and do not roll over.</li>
                </ul>
              </div>

            </div>

          </div>

        </div>
      </div>

      {error && <div className="passviewer-style-51">{error}</div>}
      {success && <div style={{ background: 'rgba(52, 211, 153, 0.1)', color: '#34d399', padding: '1rem', borderRadius: '12px', textAlign: 'center', marginBottom: '1rem', border: '1px solid rgba(52, 211, 153, 0.2)' }}>{success}</div>}

      {/* Action Buttons (Outside Card) */}
      <div className="passviewer-style-52">
        {needsRenewal ? (
          <button className="btn passviewer-style-53" onClick={handleRenew} disabled={renewing}>
            {renewing ? 'Processing...' : '🔄 Renew Pass for Next Month'}
          </button>
        ) : null}
        
        <button className="btn" onClick={handleDownload} disabled={downloading || isExpired} style={{ flex: '1 1 250px', padding: '1rem', fontSize: '1rem', background: isExpired ? '#374151' : 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: isExpired ? '#9ca3af' : '#000', borderRadius: '16px', fontWeight: '800', border: 'none', boxShadow: isExpired ? 'none' : '0 4px 15px rgba(217, 119, 6, 0.4)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          {downloading ? 'Generating...' : '↓ Save Pass to Device'}
        </button>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button className="btn passviewer-style-54" onClick={handleNativeShare} style={{ flex: '1 1 150px' }}>
            🔗 Share Link
          </button>
          
          {pass.email && (
            <button className="btn passviewer-style-54" onClick={handleResendEmail} disabled={resending} style={{ flex: '1 1 150px' }}>
              {resending ? 'Sending...' : '✉️ Email to Me'}
            </button>
          )}
        </div>
      </div>
      
      {/* Zoomed QR Code Overlay */}
      {qrZoomed && (
        <div 
          onClick={() => setQrZoomed(false)}
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out' }}
        >
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', marginBottom: '2rem' }} onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '300px', height: '300px', display: 'block', maxWidth: '80vw', maxHeight: '80vw' }} />
          </div>
          <p style={{ color: 'white', fontSize: '1.2rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '2px' }}>Tap anywhere to close</p>
        </div>
      )}

    </div>
  );
}
