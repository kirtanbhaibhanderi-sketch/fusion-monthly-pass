'use client';

import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';

export default function PassViewer({ pass }: { pass: any }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    try {
      setDownloading(true);
      // html2canvas needs a slight delay if images are still loading, but data URIs are instant
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#0f1115', // Match body background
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

  return (
    <div className="container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '2rem 1rem' }}>
      
      <div 
        ref={cardRef}
        className="glass-panel pass-card animate-fade-in" 
        style={{ 
          maxWidth: '400px', 
          width: '100%',
          padding: '2rem',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: '2rem'
        }}
      >
        {/* Glow effect */}
        <div style={{ position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%', background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, rgba(0,0,0,0) 70%)', zIndex: 0, pointerEvents: 'none' }}></div>
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '0.8rem', color: '#fbbf24', letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            VIP Member
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '0.5rem', letterSpacing: '1px', textTransform: 'uppercase', color: '#ffffff' }}>
            Monthly Pass
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center', marginBottom: '2rem' }}>
            <div style={{ padding: '0.5rem 1rem', background: 'rgba(251, 191, 36, 0.1)', border: '1px solid rgba(251, 191, 36, 0.3)', borderRadius: '20px', display: 'inline-block' }}>
              <span style={{ color: '#fbbf24', fontWeight: '600', fontSize: '0.9rem' }}>
                📍 Valid at: {pass.cinema?.name || 'Fusion Cinemas'}
              </span>
            </div>
            {pass.expiresAt && (
              <div style={{ fontSize: '0.85rem', color: '#9ca3af', fontWeight: '600', letterSpacing: '1px' }}>
                VALID THRU: <span style={{ color: '#ffffff' }}>{new Date(pass.expiresAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>
          
          <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '16px', display: 'inline-block', marginBottom: '2rem', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
            <img src={pass.qrCodeUrl} alt="QR Code" style={{ width: '200px', height: '200px', display: 'block' }} />
          </div>

          <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', fontWeight: '600' }}>{pass.name}</h3>
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px' }}>Total</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{pass.totalLimit}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px' }}>Remaining</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: pass.usesLeft > 0 ? '#10b981' : '#ef4444' }}>{pass.usesLeft}</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: '400px', flexDirection: 'column' }}>
        <button className="btn btn-primary" onClick={handleDownload} disabled={downloading} style={{ padding: '1rem', fontSize: '1.1rem' }}>
          {downloading ? 'Generating Image...' : '↓ Download Card'}
        </button>
        <button className="btn btn-success" onClick={handleWhatsAppShare} style={{ padding: '1rem', fontSize: '1.1rem', background: '#25D366', borderColor: '#25D366', color: 'white' }}>
          💬 Share to WhatsApp
        </button>
      </div>
      
    </div>
  );
}
