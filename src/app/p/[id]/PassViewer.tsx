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
      
      {displayLogoUrl && (
        <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={displayLogoUrl} alt="Cinema Logo" style={{ height: '40px', borderRadius: '8px', objectFit: 'contain' }} />
        </div>
      )}
      {pass.cinema?.name && !displayLogoUrl && (
        <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10 }}>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '900', letterSpacing: '-0.5px', color: 'var(--text-color)', textShadow: '0 2px 10px rgba(0,0,0,0.2)' }}>
            {pass.cinema.name}
          </h2>
        </div>
      )}

      <div 
        ref={cardRef}
        className="pass-card animate-fade-in" 
        style={{ 
          maxWidth: '600px', 
          width: '100%',
          margin: '0 auto 2rem auto',
          padding: 0,
          background: 'transparent',
          border: 'none',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* Background Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          src="/fusion-pass-bg.jpg" 
          alt="Digital Movie Pass" 
          style={{ width: '100%', height: 'auto', display: 'block' }} 
        />
        
        {/* Pass Holder Name Overlay */}
        <div style={{ 
          position: 'absolute', 
          top: '46.5%', 
          left: '26%', 
          width: '70%',
          textAlign: 'left',
          fontSize: 'clamp(0.8rem, 3vw, 1.3rem)', 
          fontWeight: '700', 
          letterSpacing: '2px', 
          textTransform: 'uppercase', 
          color: '#ffffff',
          textShadow: '1px 1px 2px rgba(0,0,0,0.8)'
        }}>
          {pass.name}
        </div>
      </div>

      {/* QR Code Prominently Below the Card */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem', background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', width: '100%', maxWidth: '400px' }}>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-color)' }}>Scan at Cinema Box Office</h3>
        <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '16px', display: 'inline-block', boxShadow: `0 10px 25px rgba(0,0,0,0.5), 0 0 0 2px ${themeColor}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '220px', height: '220px', display: 'block' }} />
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '3rem', width: '100%', marginTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px' }}>Total</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-color)' }}>{pass.totalLimit}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px' }}>Remaining</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: pass.usesLeft > 0 ? themeColor : 'var(--danger)' }}>{pass.usesLeft}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '400px', flexDirection: 'column' }}>
        <button className="btn btn-gold" onClick={handleDownload} disabled={downloading} style={{ padding: '1rem', fontSize: '1.1rem', background: themeColor, color: '#000' }}>
          {downloading ? 'Generating Image...' : '↓ Download Card Image'}
        </button>
        <button className="btn btn-secondary" onClick={handleNativeShare} style={{ padding: '1rem', fontSize: '1.1rem', background: 'rgba(255,255,255,0.1)', color: 'var(--text-color)', border: '1px solid rgba(255,255,255,0.2)' }}>
          🔗 Share Pass Link
        </button>
      </div>
      
    </div>
  );
}
