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
    <div className="scanner-style-1">
      <div id="qr-reader" className="scanner-style-2"></div>
      
      {initError === 'failed' && (
        <div className="scanner-style-3">
          <p className="scanner-style-4">Camera access blocked by browser.</p>
          <button 
            onClick={() => (window as any).retryScanner()} className="scanner-style-5"
          >
            Tap to Start Scanner
          </button>
        </div>
      )}
      
      {error && <div className="scanner-style-6">{error}</div>}
      
      {/* Target Reticle Overlay (Purely visual, does not restrict scan area) */}
      {!initError && (
        <div className="scanner-style-7">
          <div className="scanner-style-8">
            <div className="scanner-style-9"></div>
            <div className="scanner-style-10"></div>
            <div className="scanner-style-11"></div>
            <div className="scanner-style-12"></div>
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
