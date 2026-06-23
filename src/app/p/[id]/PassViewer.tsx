'use client';

import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';

export default function PassViewer({ pass }: { pass: any }) {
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

  const displayLogoUrl = pass.cinema?.customLogoUrl || (pass.cinema?.name ? `https://ui-avatars.com/api/?name=${encodeURIComponent(pass.cinema.name)}&background=${themeColor.replace('#', '')}&color=fff&bold=true&size=128` : null);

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

  const handleWhatsAppShare = () => {
    const text = `Hey! Here is my Fusion Cinemas VIP Monthly Pass: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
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
        <div style={{ background: '#ffffff', padding: '0.75rem 1.5rem', borderRadius: '100px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginBottom: '2rem' }}>
          <img src={displayLogoUrl} alt="Cinema Logo" style={{ height: '40px', borderRadius: pass.cinema?.customLogoUrl ? '0' : '20px', objectFit: 'contain' }} />
          {!pass.cinema?.customLogoUrl && pass.cinema?.name && <span style={{ marginLeft: '0.75rem', fontWeight: '800', fontSize: '1.1rem', color: '#111827', letterSpacing: '-0.5px' }}>{pass.cinema.name}</span>}
        </div>
      )}

      <div 
        ref={cardRef}
        className="pass-card animate-fade-in" 
        style={{ 
          maxWidth: '400px', 
          width: '100%',
          margin: '0 auto 2rem auto',
          textAlign: 'center',
          background: 'var(--card-bg)'
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '0.8rem', color: themeColor, letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            VIP Member
          </div>
          <h2 style={{ fontSize: '2.5rem', fontWeight: '900', marginBottom: '0.5rem', letterSpacing: '1px', textTransform: 'uppercase', background: `linear-gradient(135deg, ${themeColor}, #d97706)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Pass
          </h2>
          
          {/* QR Code Prominently at the Top */}
          <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '16px', display: 'inline-block', margin: '1rem 0 2rem 0', boxShadow: `0 10px 25px rgba(0,0,0,0.5), 0 0 0 2px ${themeColor}` }}>
            <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '220px', height: '220px', display: 'block' }} />
          </div>

          <h3 style={{ fontSize: '1.75rem', marginBottom: '0.5rem', fontWeight: '600', color: 'var(--text-color)' }}>{pass.name}</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ padding: '0.5rem 1rem', background: isLight ? 'rgba(0,0,0,0.05)' : 'rgba(251, 191, 36, 0.1)', border: `1px solid ${themeColor}40`, borderRadius: '20px', display: 'inline-block' }}>
              <span style={{ color: themeColor, fontWeight: '600', fontSize: '0.9rem' }}>
                📍 Valid at: {pass.cinema?.name || 'Fusion Cinemas'}
              </span>
            </div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '3rem', marginTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px' }}>Total</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-color)' }}>{pass.totalLimit}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px' }}>Remaining</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: pass.usesLeft > 0 ? themeColor : 'var(--danger)' }}>{pass.usesLeft}</div>
            </div>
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
