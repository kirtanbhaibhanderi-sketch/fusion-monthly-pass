'use client';

import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';

export default function PassViewer({ pass }: { pass: Record<string, any> }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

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
    if (!cardRef.current) return;
    try {
      setDownloading(true);
      // html2canvas needs a slight delay if images are still loading, but data URIs are instant
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: isLight ? '#ffffff' : '#0f1115',
        scale: 2, // High resolution
        useCORS: true,
      });
      
      const image = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.download = `Fusion_VIP_Pass_${pass.name.replace(/\s+/g, '_')}.png`;
      link.href = image;
      link.click();
    } catch (err) {
      console.error('Failed to generate image:', err);
      alert('Failed to download the card. Please try taking a screenshot!');
    } finally {
      setDownloading(false);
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

  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div className="container" style={{ ...themeStyles, backgroundColor: '#020617', color: 'var(--text-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '2rem 1rem' }}>
      
      {/* 3D Flip Card Container (HORIZONTAL) */}
      <div 
        style={{ 
          perspective: '1500px', 
          width: '100%', 
          maxWidth: '650px', 
          height: '380px', 
          margin: '0 auto 2rem auto',
          position: 'relative'
        }}
      >
        {/* Animated Tap Indicator */}
        {!isFlipped && (
          <div style={{ position: 'absolute', top: '-30px', right: '10px', color: '#9ca3af', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', zIndex: 50, animation: 'pulse 2s infinite' }}>
            <span>Tap to flip</span> 👆
          </div>
        )}

        <div 
          ref={cardRef}
          className="pass-card-inner" 
          onClick={() => setIsFlipped(!isFlipped)}
          style={{ 
            width: '100%', 
            height: '100%',
            position: 'relative',
            transition: 'transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            transformStyle: 'preserve-3d',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            cursor: 'pointer'
          }}
        >
          {/* ========================================== */}
          {/* FRONT OF THE CARD (HORIZONTAL)             */}
          {/* ========================================== */}
          <div style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: 'linear-gradient(135deg, #0f172a 0%, #020617 100%)',
            borderRadius: '24px',
            boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(251, 191, 36, 0.4), inset 0 2px 20px rgba(255,255,255,0.05)',
            overflow: 'hidden',
            display: 'flex',
            color: 'white',
            fontFamily: "'Inter', sans-serif"
          }}>
            {/* Premium Gold Glow Accent */}
            <div style={{ position: 'absolute', top: '-30%', right: '-20%', width: '80%', height: '160%', background: 'radial-gradient(ellipse at right center, rgba(251, 191, 36, 0.12) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }}></div>
            {/* Subtle Abstract Wave Pattern */}
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.03, backgroundImage: 'repeating-radial-gradient(circle at 0 0, transparent 0, #ffffff 1px, transparent 1px, transparent 100%)', backgroundSize: '20px 20px', pointerEvents: 'none', zIndex: 0 }}></div>

            <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', width: '100%', padding: '2.5rem' }}>
              
              {/* Top Row: Branding (Left) and Card Type (Right) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {displayLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={displayLogoUrl} alt="Cinema Logo" style={{ height: '35px', objectFit: 'contain' }} />
                  ) : pass.cinema?.name ? (
                    <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '900', letterSpacing: '2px', color: '#ffffff', textTransform: 'uppercase' }}>
                      {pass.cinema.name}
                    </h2>
                  ) : null}
                </div>
                
                <div style={{ textAlign: 'right' }}>
                  <h3 style={{ margin: 0, fontSize: '0.65rem', letterSpacing: '4px', fontWeight: '700', color: '#fbbf24', textTransform: 'uppercase' }}>
                    Exclusive VIP
                  </h3>
                  <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', letterSpacing: '1px', color: '#ffffff' }}>
                    MONTHLY PASS
                  </h1>
                </div>
              </div>

              {/* Middle Row: Luxury Icon / "Chip" Area */}
              <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                <div style={{ 
                  width: '45px', 
                  height: '35px', 
                  background: 'linear-gradient(135deg, #fcd34d 0%, #d97706 100%)', 
                  borderRadius: '6px',
                  opacity: 0.9,
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.5), 0 4px 10px rgba(0,0,0,0.5)',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  position: 'relative'
                }}>
                  {/* Faux Chip Details */}
                  <div style={{ position: 'absolute', width: '1px', height: '100%', background: 'rgba(0,0,0,0.2)', left: '30%' }}></div>
                  <div style={{ position: 'absolute', width: '1px', height: '100%', background: 'rgba(0,0,0,0.2)', right: '30%' }}></div>
                  <div style={{ position: 'absolute', width: '100%', height: '1px', background: 'rgba(0,0,0,0.2)', top: '40%' }}></div>
                </div>
              </div>

              {/* Bottom Row: Name (Left) and Allowance (Right) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', width: '100%' }}>
                
                {/* Embossed Name */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.6rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                    Pass Holder
                  </span>
                  <span style={{ 
                    fontSize: '1.6rem', 
                    fontWeight: '800', 
                    letterSpacing: '3px', 
                    color: '#e5e7eb',
                    textTransform: 'uppercase',
                    textShadow: '1px 1px 2px rgba(0,0,0,0.8), -1px -1px 1px rgba(255,255,255,0.1)'
                  }}>
                    {pass.name}
                  </span>
                </div>

                {/* Sleek Allowance Indicator */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: '0.6rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                    Valid For
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ 
                      fontSize: '1.8rem', 
                      fontWeight: '900', 
                      lineHeight: '1',
                      background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                    }}>
                      {pass.totalLimit}
                    </span>
                    <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#ffffff', letterSpacing: '1px', lineHeight: '1.2' }}>
                      MOVIES<br/><span style={{fontSize: '0.6rem', color: '#9ca3af'}}>PER MONTH</span>
                    </span>
                  </div>
                </div>

              </div>

            </div>
          </div>


          {/* ========================================== */}
          {/* BACK OF THE CARD (HORIZONTAL)              */}
          {/* ========================================== */}
          <div style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: 'linear-gradient(160deg, #020617 0%, #0f172a 100%)',
            borderRadius: '24px',
            boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(255, 255, 255, 0.1)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            color: 'white',
            fontFamily: "'Inter', sans-serif"
          }}>
            {/* Magnetic Stripe Aesthetic */}
            <div style={{ width: '100%', height: '50px', background: '#000', marginTop: '1.5rem', opacity: 0.8 }}></div>

            <div style={{ padding: '1.5rem', flex: 1, display: 'flex', gap: '2rem' }}>
              
              {/* Left Side: QR Code */}
              <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', border: '1px solid rgba(251, 191, 36, 0.1)', minWidth: '180px' }}>
                <h3 style={{ fontSize: '0.65rem', marginBottom: '0.5rem', color: '#9ca3af', letterSpacing: '2px', textTransform: 'uppercase' }}>Scan at Box Office</h3>
                
                <div style={{ background: '#ffffff', padding: '0.4rem', borderRadius: '12px', display: 'inline-block' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '100px', height: '100px', display: 'block' }} />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: '0.8rem' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.6rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px' }}>Total</div>
                    <div style={{ fontSize: '1rem', fontWeight: '800', color: '#e5e7eb' }}>{pass.totalLimit}</div>
                  </div>
                  <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.6rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px' }}>Left</div>
                    <div style={{ fontSize: '1rem', fontWeight: '800', color: pass.usesLeft > 0 ? '#fbbf24' : '#ef4444' }}>{pass.usesLeft}</div>
                  </div>
                </div>
              </div>

              {/* Right Side: Terms and Conditions */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <h4 style={{ fontSize: '0.75rem', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.8rem' }}>Terms & Conditions</h4>
                <ul style={{ fontSize: '0.7rem', color: '#9ca3af', lineHeight: '1.5', margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <li>Valid only for the named Pass Holder. Non-transferable.</li>
                  <li>Valid for regular 2D screenings. No IMAX/3D unless specified.</li>
                  <li>Must present matching Photo ID at the Box Office.</li>
                  <li>Unused tickets expire at the end of the 30-day period.</li>
                  <li>Management reserves the right to revoke pass for misuse.</li>
                </ul>
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* Action Buttons (Outside Card) */}
      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '650px', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn" onClick={handleDownload} disabled={downloading} style={{ flex: '1 1 250px', padding: '1rem', fontSize: '1rem', background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: '#000', borderRadius: '16px', fontWeight: '800', border: 'none', boxShadow: '0 4px 15px rgba(217, 119, 6, 0.4)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          {downloading ? 'Generating...' : '↓ Save Pass to Phone'}
        </button>
        <button className="btn" onClick={handleNativeShare} style={{ flex: '1 1 250px', padding: '1rem', fontSize: '1rem', background: 'rgba(255,255,255,0.05)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>
          🔗 Share VIP Link
        </button>
      </div>
      
    </div>
  );
}
