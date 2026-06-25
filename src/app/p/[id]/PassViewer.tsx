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

      {/* The Premium Digital Card */}
      <div 
        ref={cardRef}
        className="pass-card animate-fade-in" 
        style={{ 
          maxWidth: '550px', 
          width: '100%',
          margin: '0 auto 2rem auto',
          background: 'linear-gradient(145deg, #0f172a 0%, #020617 100%)',
          borderRadius: '24px',
          boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 1), inset 0 0 0 1px rgba(251, 191, 36, 0.2), inset 0 2px 10px rgba(255,255,255,0.05)',
          overflow: 'hidden',
          position: 'relative',
          padding: '2.5rem 2rem',
          color: 'white',
          fontFamily: "'Inter', sans-serif"
        }}
      >
        {/* Premium Gold Glow Accent */}
        <div style={{
          position: 'absolute',
          top: '-30%',
          right: '-20%',
          width: '80%',
          height: '100%',
          background: 'radial-gradient(ellipse at center, rgba(251, 191, 36, 0.12) 0%, transparent 60%)',
          pointerEvents: 'none',
          zIndex: 0
        }}></div>

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Top Section: Title & Cinema */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <h3 style={{ fontSize: '0.85rem', letterSpacing: '4px', fontWeight: '700', marginBottom: '0.5rem', color: '#fbbf24', textTransform: 'uppercase' }}>
                Exclusive VIP
              </h3>
              <h1 style={{ 
                fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', 
                fontWeight: '900', 
                lineHeight: '1.1',
                letterSpacing: '-1px',
                color: '#ffffff',
                marginBottom: '0.2rem'
              }}>
                MONTHLY PASS
              </h1>
              <p style={{ fontSize: '0.8rem', letterSpacing: '2px', color: '#9ca3af', textTransform: 'uppercase' }}>
                Unite Through Entertainment
              </p>
            </div>
            {/* Minimalist Icon */}
            <div style={{ background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', padding: '0.75rem', borderRadius: '16px', boxShadow: '0 10px 20px rgba(217, 119, 6, 0.3)' }}>
              <span style={{ fontSize: '1.5rem', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }}>🎬</span>
            </div>
          </div>

          {/* Pass Holder Name Field (Engraved Look) */}
          <div style={{ 
            border: '1px solid rgba(251, 191, 36, 0.1)', 
            borderRadius: '16px', 
            padding: '1.25rem',
            background: 'rgba(0,0,0,0.4)',
            boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem'
          }}>
            <span style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase' }}>Pass Holder</span>
            <span style={{ 
              fontSize: '1.5rem', 
              fontWeight: '800',
              letterSpacing: '1px',
              background: 'linear-gradient(to right, #ffffff, #9ca3af)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textTransform: 'uppercase'
            }}>{pass.name}</span>
          </div>

          {/* Movie Allowance Badge */}
          <div style={{
            border: '1px solid rgba(255,255,255,0.05)',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0.2) 100%)',
            padding: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.5rem',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.85rem', color: '#9ca3af', letterSpacing: '2px', fontWeight: '600', textTransform: 'uppercase' }}>Valid For</div>
              <div style={{ fontSize: '1.2rem', fontWeight: '700', color: '#e5e7eb', letterSpacing: '1px' }}>ANY SHOW</div>
            </div>
            
            <div style={{ width: '1px', height: '40px', background: 'rgba(255,255,255,0.1)' }}></div>
            
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '3.5rem', fontWeight: '900', lineHeight: '1', background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {pass.totalLimit}
              </span>
              <span style={{ fontSize: '1.1rem', fontWeight: '700', color: '#ffffff', letterSpacing: '2px' }}>
                MOVIES<br/><span style={{fontSize: '0.75rem', color: '#9ca3af', fontWeight: '500'}}>PER MONTH</span>
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* QR Code and Usage Stats Below the Card */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem', background: 'rgba(255,255,255,0.03)', padding: '2.5rem', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', width: '100%', maxWidth: '550px', backdropFilter: 'blur(10px)' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#9ca3af', letterSpacing: '1px', textTransform: 'uppercase' }}>Scan at Box Office</h3>
        <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '20px', display: 'inline-block', boxShadow: `0 20px 40px rgba(0,0,0,0.6), 0 0 0 4px rgba(251, 191, 36, 0.2)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '200px', height: '200px', display: 'block' }} />
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'space-around', width: '100%', marginTop: '2.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '2.5rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.5rem' }}>Total Uses</div>
            <div style={{ fontSize: '2rem', fontWeight: '800', color: '#e5e7eb' }}>{pass.totalLimit}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.5rem' }}>Remaining</div>
            <div style={{ fontSize: '2rem', fontWeight: '800', color: pass.usesLeft > 0 ? '#fbbf24' : '#ef4444' }}>{pass.usesLeft}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '550px', flexDirection: 'column' }}>
        <button className="btn" onClick={handleDownload} disabled={downloading} style={{ padding: '1rem', fontSize: '1rem', background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', color: '#000', borderRadius: '12px', fontWeight: '700', border: 'none', boxShadow: '0 4px 15px rgba(217, 119, 6, 0.4)' }}>
          {downloading ? 'Generating Image...' : '↓ Save Premium Card Image'}
        </button>
        <button className="btn" onClick={handleNativeShare} style={{ padding: '1rem', fontSize: '1rem', background: 'rgba(255,255,255,0.05)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontWeight: '600' }}>
          🔗 Share VIP Link
        </button>
      </div>
      
    </div>
  );
}
