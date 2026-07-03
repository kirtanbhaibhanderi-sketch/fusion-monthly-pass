'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { useRouter } from 'next/navigation';

export default function Scanner() {
  const [error, setError] = useState('');
  const [initError, setInitError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isStartingRef = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode("qr-reader");
    }
    const scanner = scannerRef.current;

    const onScanSuccess = (decodedText: string) => {
      try {
        const url = new URL(decodedText);
        if (url.pathname === '/scan' && url.searchParams.get('id')) {
          if (scanner.isScanning) {
            scanner.stop().catch(() => {});
          }
          router.push(`/scan?id=${url.searchParams.get('id')}`);
        } else {
          setError('Invalid QR Code. Please scan a valid VIP Pass.');
        }
      } catch (e) {
        setError('Invalid QR Code format.');
      }
    };

    const startScanner = async () => {
      if (scanner.isScanning || isStartingRef.current) return;
      isStartingRef.current = true;
      setInitError('');
      
      try {
        // Step 1: Explicitly request camera permissions and enumerate devices
        // This is much more reliable on strict browsers like Brave and iOS Safari
        const devices = await Html5Qrcode.getCameras();
        
        if (devices && devices.length > 0) {
          let backCameraId = devices[0].id;
          
          // Try to specifically find the back camera by its label
          for (const device of devices) {
            const label = device.label.toLowerCase();
            if (label.includes('back') || label.includes('environment') || label.includes('rear')) {
              backCameraId = device.id;
              break;
            }
          }
          
          // If we couldn't identify it by label, usually the last camera in the list is the back one on mobile
          if (backCameraId === devices[0].id && devices.length > 1) {
            backCameraId = devices[devices.length - 1].id;
          }
          
          // Step 2: Start the scanner with the specific device ID
          await scanner.start(
            backCameraId,
            { 
              fps: 20,
              // Let the library determine the best resolution for this specific camera
            },
            onScanSuccess,
            () => {}
          );
        } else {
          throw new Error("No cameras found on this device.");
        }
      } catch (err) {
        console.error("Scanner initialization failed:", err);
        setInitError('failed');
      } finally {
        isStartingRef.current = false;
      }
    };

    // Attach to window so we can trigger it from the button
    (window as any).retryScanner = startScanner;

    startScanner();

    return () => {
      if (scanner.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, [router]);

  return (
    <div style={{ width: '100%', position: 'relative' }}>
      <div id="qr-reader" style={{ width: '100%', margin: '0 auto', borderRadius: '16px', overflow: 'hidden', border: 'none', background: 'rgba(0,0,0,0.5)', minHeight: '60vh' }}></div>
      
      {initError === 'failed' && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)', borderRadius: '16px', zIndex: 10 }}>
          <p style={{ color: 'white', marginBottom: '1rem', fontWeight: 'bold' }}>Camera access blocked by browser.</p>
          <button 
            onClick={() => (window as any).retryScanner()} 
            style={{ padding: '1rem 2rem', fontSize: '1.25rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 12px rgba(234, 179, 8, 0.4)' }}
          >
            Tap to Start Scanner
          </button>
        </div>
      )}
      
      {error && <div style={{ color: 'var(--danger)', marginTop: '1.5rem', fontWeight: 'bold', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px' }}>{error}</div>}
      
      {/* Target Reticle Overlay (Purely visual, does not restrict scan area) */}
      {!initError && (
        <div style={{ pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: '70%', aspectRatio: '1/1', border: '2px solid rgba(255,255,255,0.1)', borderRadius: '24px', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '-2px', left: '-2px', width: '30px', height: '30px', borderTop: '4px solid var(--primary)', borderLeft: '4px solid var(--primary)', borderTopLeftRadius: '24px' }}></div>
            <div style={{ position: 'absolute', top: '-2px', right: '-2px', width: '30px', height: '30px', borderTop: '4px solid var(--primary)', borderRight: '4px solid var(--primary)', borderTopRightRadius: '24px' }}></div>
            <div style={{ position: 'absolute', bottom: '-2px', left: '-2px', width: '30px', height: '30px', borderBottom: '4px solid var(--primary)', borderLeft: '4px solid var(--primary)', borderBottomLeftRadius: '24px' }}></div>
            <div style={{ position: 'absolute', bottom: '-2px', right: '-2px', width: '30px', height: '30px', borderBottom: '4px solid var(--primary)', borderRight: '4px solid var(--primary)', borderBottomRightRadius: '24px' }}></div>
          </div>
        </div>
      )}
      
      <style jsx global>{`
        #qr-reader video {
          object-fit: cover !important;
          width: 100% !important;
          border-radius: 16px !important;
        }
      `}</style>
    </div>
  );
}
