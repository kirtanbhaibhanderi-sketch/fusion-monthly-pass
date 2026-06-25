'use client';

import { useEffect, useState } from 'react';

export default function ScanFeedback({ isValid, message }: { isValid: boolean, message: string }) {
  const [showFlash, setShowFlash] = useState(true);

  useEffect(() => {
    // Play Audio
    const playBeep = () => {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.type = isValid ? 'sine' : 'sawtooth';
        osc.frequency.setValueAtTime(isValid ? 800 : 200, ctx.currentTime); // High pitch for success, low for error
        if (!isValid) {
          osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.5); // Descending pitch for error
        }
        
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } catch (err) {
        console.error('Audio playback failed', err);
      }
    };

    playBeep();

    // Hide full screen flash after 1.5 seconds
    const timer = setTimeout(() => {
      setShowFlash(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [isValid]);

  if (!showFlash) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: isValid ? '#22c55e' : '#ef4444',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      animation: 'fadeOut 0.5s ease-out 1s forwards'
    }}>
      <div style={{ fontSize: '100px', marginBottom: '2rem' }}>
        {isValid ? '✅' : '❌'}
      </div>
      <h1 style={{ fontSize: '3rem', fontWeight: 'bold', textAlign: 'center', padding: '0 1rem' }}>
        {message}
      </h1>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fadeOut {
          to { opacity: 0; visibility: hidden; }
        }
      `}} />
    </div>
  );
}
