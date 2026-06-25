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
      
      {/* 3D Flip Card Container */}
      <div 
        style={{ 
          perspective: '1500px', 
          width: '100%', 
          maxWidth: '380px', 
          height: '620px', 
          margin: '0 auto 2rem auto',
          position: 'relative'
        }}
      >
        {/* Animated Tap Indicator */}
        {!isFlipped && (
          <div style={{ position: 'absolute', top: '-30px', right: '20px', color: '#9ca3af', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', zIndex: 50, animation: 'pulse 2s infinite' }}>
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
          {/* FRONT OF THE CARD                          */}
          {/* ========================================== */}
          <div style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: 'linear-gradient(160deg, #0f172a 0%, #020617 100%)',
            borderRadius: '24px',
            boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(251, 191, 36, 0.3), inset 0 2px 10px rgba(255,255,255,0.05)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            color: 'white',
            fontFamily: "'Inter', sans-serif"
          }}>
            {/* Premium Gold Glow Accent */}
            <div style={{ position: 'absolute', top: '-10%', right: '-20%', width: '100%', height: '60%', background: 'radial-gradient(ellipse at top right, rgba(251, 191, 36, 0.15) 0%, transparent 60%)', pointerEvents: 'none', zIndex: 0 }}></div>

            <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', padding: '2rem', flex: 1, justifyContent: 'space-between' }}>
              
              <div style={{ width: '100%' }}>
                {/* Cinema Branding */}
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '2.5rem' }}>
                  {displayLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={displayLogoUrl} alt="Cinema Logo" style={{ height: '45px', objectFit: 'contain' }} />
                  ) : pass.cinema?.name ? (
                    <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '900', letterSpacing: '1px', color: '#ffffff', textTransform: 'uppercase', textAlign: 'center' }}>
                      {pass.cinema.name}
                    </h2>
                  ) : null}
                </div>

                {/* Top Section: Title */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '2.5rem' }}>
                  <h3 style={{ fontSize: '0.75rem', letterSpacing: '4px', fontWeight: '700', marginBottom: '0.5rem', color: '#fbbf24', textTransform: 'uppercase' }}>
                    Exclusive VIP
                  </h3>
                  <h1 style={{ fontSize: '2rem', fontWeight: '900', lineHeight: '1.1', letterSpacing: '-1px', color: '#ffffff', marginBottom: '0.2rem' }}>
                    MONTHLY PASS
                  </h1>
                </div>
              </div>

              {/* Central Metallic Strip */}
              <div style={{ width: '100%', height: '1px', background: 'linear-gradient(90deg, transparent, rgba(251, 191, 36, 0.3), transparent)', margin: '1rem 0' }}></div>

              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
                {/* Pass Holder Name Field (Engraved Look) */}
                <div style={{ 
                  border: '1px solid rgba(251, 191, 36, 0.15)', 
                  borderRadius: '16px', 
                  padding: '1rem 1.5rem',
                  background: 'rgba(0,0,0,0.4)',
                  boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: '100%'
                }}>
                  <span style={{ fontSize: '0.65rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Pass Holder</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: '800', letterSpacing: '1px', background: 'linear-gradient(to right, #ffffff, #d1d5db)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', textTransform: 'uppercase', textAlign: 'center' }}>
                    {pass.name}
                  </span>
                </div>

                {/* Movie Allowance Badge */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0.2) 100%)',
                  borderRadius: '16px',
                  padding: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '1rem',
                  border: '1px solid rgba(255,255,255,0.05)',
                  width: '100%'
                }}>
                  <span style={{ fontSize: '2.5rem', fontWeight: '900', lineHeight: '1', color: '#fbbf24' }}>
                    {pass.totalLimit}
                  </span>
                  <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#ffffff', letterSpacing: '1px', lineHeight: '1.2' }}>
                    MOVIES<br/><span style={{fontSize: '0.65rem', color: '#9ca3af'}}>PER MONTH</span>
                  </span>
                </div>
              </div>

            </div>
          </div>


          {/* ========================================== */}
          {/* BACK OF THE CARD                           */}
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
            <div style={{ width: '100%', height: '40px', background: '#000', marginTop: '2rem', opacity: 0.8 }}></div>

            <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
              
              {/* QR Code Section */}
              <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', border: '1px solid rgba(251, 191, 36, 0.1)', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '0.75rem', marginBottom: '1rem', color: '#9ca3af', letterSpacing: '2px', textTransform: 'uppercase' }}>Scan at Box Office</h3>
                
                <div style={{ background: '#ffffff', padding: '0.5rem', borderRadius: '12px', display: 'inline-block' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '130px', height: '130px', display: 'block' }} />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: '1rem' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.2rem' }}>Total</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#e5e7eb' }}>{pass.totalLimit}</div>
                  </div>
                  <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.2rem' }}>Remaining</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '800', color: pass.usesLeft > 0 ? '#fbbf24' : '#ef4444' }}>{pass.usesLeft}</div>
                  </div>
                </div>
              </div>

              {/* Terms and Conditions (On the Back!) */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <h4 style={{ fontSize: '0.7rem', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.5rem', textAlign: 'center' }}>Terms & Conditions</h4>
                <ul style={{ fontSize: '0.65rem', color: '#9ca3af', lineHeight: '1.4', margin: 0, paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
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
      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '380px', flexDirection: 'column' }}>
        <button className="btn" onClick={handleDownload} disabled={downloading} style={{ padding: '1rem', fontSize: '1rem', background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: '#000', borderRadius: '16px', fontWeight: '800', border: 'none', boxShadow: '0 4px 15px rgba(217, 119, 6, 0.4)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          {downloading ? 'Generating...' : '↓ Save Pass to Phone'}
        </button>
        <button className="btn" onClick={handleNativeShare} style={{ padding: '1rem', fontSize: '1rem', background: 'rgba(255,255,255,0.05)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>
          🔗 Share VIP Link
        </button>
      </div>
      
    </div>
  );
}
