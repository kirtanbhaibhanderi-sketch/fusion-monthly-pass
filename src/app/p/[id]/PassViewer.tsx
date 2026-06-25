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

  return (
    <div className="container" style={{ ...themeStyles, backgroundColor: '#020617', color: 'var(--text-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '2rem 1rem' }}>
      
      {/* The Premium Digital Card (Vertical Aspect Ratio) */}
      <div 
        ref={cardRef}
        className="pass-card animate-fade-in" 
        style={{ 
          maxWidth: '400px', 
          width: '100%',
          margin: '0 auto 2rem auto',
          background: 'linear-gradient(160deg, #0f172a 0%, #020617 100%)',
          borderRadius: '24px',
          boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(251, 191, 36, 0.3), inset 0 2px 10px rgba(255,255,255,0.05)',
          overflow: 'hidden',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          color: 'white',
          fontFamily: "'Inter', sans-serif"
        }}
      >
        {/* Premium Gold Glow Accent */}
        <div style={{
          position: 'absolute',
          top: '-10%',
          right: '-20%',
          width: '100%',
          height: '60%',
          background: 'radial-gradient(ellipse at top right, rgba(251, 191, 36, 0.15) 0%, transparent 60%)',
          pointerEvents: 'none',
          zIndex: 0
        }}></div>

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', padding: '2rem', flex: 1 }}>
          
          {/* Cinema Branding (Inside the Card) */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1.5rem' }}>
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
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '0.75rem', letterSpacing: '4px', fontWeight: '700', marginBottom: '0.5rem', color: '#fbbf24', textTransform: 'uppercase' }}>
              Exclusive VIP
            </h3>
            <h1 style={{ 
              fontSize: '2rem', 
              fontWeight: '900', 
              lineHeight: '1.1',
              letterSpacing: '-1px',
              color: '#ffffff',
              marginBottom: '0.2rem'
            }}>
              MONTHLY PASS
            </h1>
          </div>

          {/* Pass Holder Name Field (Engraved Look) */}
          <div style={{ 
            border: '1px solid rgba(251, 191, 36, 0.15)', 
            borderRadius: '16px', 
            padding: '1rem',
            background: 'rgba(0,0,0,0.4)',
            boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            marginBottom: '1.5rem'
          }}>
            <span style={{ fontSize: '0.65rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Pass Holder</span>
            <span style={{ 
              fontSize: '1.4rem', 
              fontWeight: '800',
              letterSpacing: '1px',
              background: 'linear-gradient(to right, #ffffff, #d1d5db)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textTransform: 'uppercase',
              textAlign: 'center'
            }}>{pass.name}</span>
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
            marginBottom: '2rem',
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            <span style={{ fontSize: '2.5rem', fontWeight: '900', lineHeight: '1', color: '#fbbf24' }}>
              {pass.totalLimit}
            </span>
            <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#ffffff', letterSpacing: '1px', lineHeight: '1.2' }}>
              MOVIES<br/><span style={{fontSize: '0.65rem', color: '#9ca3af'}}>PER MONTH</span>
            </span>
          </div>

          {/* QR Code Section (Inside the Card) */}
          <div style={{ marginTop: 'auto', background: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', border: '1px solid rgba(251, 191, 36, 0.1)' }}>
            <h3 style={{ fontSize: '0.75rem', marginBottom: '1rem', color: '#9ca3af', letterSpacing: '2px', textTransform: 'uppercase' }}>Scan at Box Office</h3>
            
            <div style={{ background: '#ffffff', padding: '0.5rem', borderRadius: '12px', display: 'inline-block', boxShadow: `0 10px 20px rgba(0,0,0,0.4)` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '150px', height: '150px', display: 'block' }} />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: '1.5rem' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.2rem' }}>Total</div>
                <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#e5e7eb' }}>{pass.totalLimit}</div>
              </div>
              <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.2rem' }}>Remaining</div>
                <div style={{ fontSize: '1.2rem', fontWeight: '800', color: pass.usesLeft > 0 ? '#fbbf24' : '#ef4444' }}>{pass.usesLeft}</div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Action Buttons (Outside Card) */}
      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '400px', flexDirection: 'column' }}>
        <button className="btn" onClick={handleDownload} disabled={downloading} style={{ padding: '1rem', fontSize: '1rem', background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: '#000', borderRadius: '16px', fontWeight: '800', border: 'none', boxShadow: '0 4px 15px rgba(217, 119, 6, 0.4)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          {downloading ? 'Generating...' : '↓ Save Pass to Phone'}
        </button>
        <button className="btn" onClick={handleNativeShare} style={{ padding: '1rem', fontSize: '1rem', background: 'rgba(255,255,255,0.05)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>
          🔗 Share VIP Link
        </button>
      </div>

      {/* Terms and Conditions */}
      <div style={{ width: '100%', maxWidth: '400px', marginTop: '2rem', padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
        <h4 style={{ fontSize: '0.8rem', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '1rem', textAlign: 'center' }}>Terms & Conditions</h4>
        <ul style={{ fontSize: '0.7rem', color: '#9ca3af', lineHeight: '1.6', margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <li>This digital pass is valid only for the named Pass Holder and cannot be transferred.</li>
          <li>Valid for {pass.totalLimit} regular 2D movie screenings within 30 days of purchase.</li>
          <li>Not valid for special premieres, 3D, IMAX, or VIP recliner seating unless specified.</li>
          <li>Pass must be presented with a valid matching Photo ID at the Box Office.</li>
          <li>Unused movie tickets do not roll over to the next month.</li>
          <li>Management reserves the right to revoke the pass without refund in case of misuse.</li>
        </ul>
      </div>
      
    </div>
  );
}
