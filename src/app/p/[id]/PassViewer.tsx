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
    <div className="container" style={{ ...themeStyles, backgroundColor: 'var(--bg-color)', color: 'var(--text-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '2rem 1rem' }}>
      
      {/* Header Logo */}
      {displayLogoUrl ? (
        <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={displayLogoUrl} alt="Cinema Logo" style={{ height: '40px', borderRadius: '8px', objectFit: 'contain' }} />
        </div>
      ) : pass.cinema?.name && (
        <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10 }}>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '900', letterSpacing: '-0.5px', color: 'var(--text-color)', textShadow: '0 2px 10px rgba(0,0,0,0.2)' }}>
            {pass.cinema.name}
          </h2>
        </div>
      )}

      {/* The Recreated Digital Card */}
      <div 
        ref={cardRef}
        className="pass-card animate-fade-in" 
        style={{ 
          maxWidth: '650px', 
          width: '100%',
          margin: '0 auto 2rem auto',
          background: 'linear-gradient(135deg, #0A192F 0%, #061021 100%)',
          borderRadius: '24px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255,255,255,0.1)',
          overflow: 'hidden',
          position: 'relative',
          padding: '2rem',
          color: 'white',
          fontFamily: "'Inter', sans-serif"
        }}
      >
        {/* Red Swoosh Background Accent */}
        <div style={{
          position: 'absolute',
          top: '-20%',
          right: '-20%',
          width: '60%',
          height: '140%',
          background: 'radial-gradient(ellipse at right center, rgba(220, 38, 38, 0.4) 0%, rgba(153, 27, 27, 0.1) 40%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0
        }}></div>

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Top Section: Title */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <h3 style={{ fontSize: '1.1rem', letterSpacing: '2px', fontWeight: '600', marginBottom: '0.2rem', color: '#e5e7eb' }}>MONTHLY</h3>
            <h1 style={{ 
              fontSize: 'clamp(2rem, 5vw, 3rem)', 
              fontWeight: '900', 
              lineHeight: '1.1',
              letterSpacing: '-1px',
              background: 'linear-gradient(to right, #f59e0b, #ef4444)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '0.5rem'
            }}>
              DIGITAL<br />MOVIE PASS
            </h1>
            <p style={{ fontSize: '0.85rem', letterSpacing: '1px', color: '#9ca3af', textTransform: 'uppercase' }}>
              Your Movies. Your Month. Your Pass.
            </p>
          </div>

          {/* Pass Holder Name Field */}
          <div style={{ 
            border: '1px solid rgba(255,255,255,0.15)', 
            borderRadius: '12px', 
            padding: '1rem',
            background: 'rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.5rem', borderRadius: '50%' }}>
              👤
            </div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.85rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '1px' }}>PASS HOLDER NAME:</span>
              <span style={{ 
                flex: 1, 
                borderBottom: '2px dotted rgba(255,255,255,0.3)', 
                fontSize: '1.2rem', 
                fontWeight: '700',
                color: '#fbbf24',
                paddingBottom: '0.2rem',
                minWidth: '150px'
              }}>{pass.name}</span>
            </div>
          </div>

          {/* Ticket Stub Section */}
          <div style={{
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '16px',
            background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0.2) 100%)',
            display: 'flex',
            position: 'relative'
          }}>
            {/* Cutouts for ticket look */}
            <div style={{ position: 'absolute', top: '50%', left: '-8px', width: '16px', height: '16px', background: '#0A192F', borderRadius: '50%', transform: 'translateY(-50%)' }}></div>
            <div style={{ position: 'absolute', top: '50%', right: '-8px', width: '16px', height: '16px', background: '#0A192F', borderRadius: '50%', transform: 'translateY(-50%)' }}></div>

            <div style={{ flex: 1, padding: '1.5rem', borderRight: '2px dashed rgba(255,255,255,0.2)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ fontSize: '0.9rem', color: '#e5e7eb', letterSpacing: '1px', fontWeight: '600' }}>WATCH</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '4rem', fontWeight: '900', lineHeight: '1' }}>{pass.totalLimit}</span>
                <span style={{ fontSize: '1.2rem', fontWeight: '600' }}>MOVIES<br/><span style={{fontSize: '0.8rem', color: '#9ca3af'}}>IN A MONTH</span></span>
              </div>
            </div>
            <div style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ fontSize: '0.9rem', color: '#e5e7eb', letterSpacing: '1px', fontWeight: '600', marginBottom: '0.5rem' }}>ONLY AT</div>
              <div style={{ fontSize: '2.5rem', fontWeight: '900', color: '#fbbf24' }}>
                {pass.cinema?.currency === 'USD' ? '$' : '₹'}{pass.cinema?.price || '449'}/-
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'center', fontSize: '0.75rem', color: '#6b7280', letterSpacing: '1px' }}>
            ONE PASS. {pass.totalLimit} MOVIES. ENDLESS ENTERTAINMENT.
          </div>

          {/* Footer Features */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', 
            gap: '1rem',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: '1.5rem',
            marginTop: '0.5rem'
          }}>
            {[
              { icon: '📱', title: 'DIGITAL ACCESS', sub: 'EASY & CONTACTLESS' },
              { icon: '📅', title: 'VALID FOR', sub: '1 MONTH' },
              { icon: '🎬', title: 'ANY MOVIE', sub: 'ANY SHOW' },
              { icon: '👥', title: 'SHARE EXPERIENCE', sub: 'CREATE MEMORIES' }
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>{f.icon}</div>
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#e5e7eb' }}>{f.title}</div>
                  <div style={{ fontSize: '0.6rem', color: '#9ca3af' }}>{f.sub}</div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* QR Code and Usage Stats Below the Card */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem', background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.1)', width: '100%', maxWidth: '650px' }}>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', color: 'var(--text-color)' }}>Scan at Cinema Box Office</h3>
        <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '16px', display: 'inline-block', boxShadow: `0 10px 25px rgba(0,0,0,0.5), 0 0 0 2px ${themeColor}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '220px', height: '220px', display: 'block' }} />
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '4rem', width: '100%', marginTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.85rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Total Uses</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-color)' }}>{pass.totalLimit}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.85rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Remaining</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: pass.usesLeft > 0 ? themeColor : 'var(--danger)' }}>{pass.usesLeft}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '650px', flexDirection: 'column' }}>
        <button className="btn btn-gold" onClick={handleDownload} disabled={downloading} style={{ padding: '1rem', fontSize: '1.1rem', background: themeColor, color: '#000', borderRadius: '12px' }}>
          {downloading ? 'Generating Image...' : '↓ Download Card Image'}
        </button>
        <button className="btn btn-secondary" onClick={handleNativeShare} style={{ padding: '1rem', fontSize: '1.1rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-color)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}>
          🔗 Share Pass Link
        </button>
      </div>
      
    </div>
  );
}
