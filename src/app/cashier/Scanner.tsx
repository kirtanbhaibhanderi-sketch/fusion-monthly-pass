'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useRouter } from 'next/navigation';

export default function Scanner() {
  const [scanning, setScanning] = useState(true);
  const [error, setError] = useState('');
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Create the scanner instance
    scannerRef.current = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: {width: 250, height: 250} },
      /* verbose= */ false
    );

    const onScanSuccess = (decodedText: string) => {
      // The QR code contains a full URL: https://.../scan?id=123
      try {
        const url = new URL(decodedText);
        // Ensure it's a scan URL
        if (url.pathname === '/scan' && url.searchParams.get('id')) {
          setScanning(false);
          scannerRef.current?.clear();
          // Navigate to the scan page! 
          // Since the cashier is already logged in, this will show the validation screen instantly.
          router.push(`/scan?id=${url.searchParams.get('id')}`);
        } else {
          setError('Invalid QR Code. Please scan a valid VIP Pass.');
        }
      } catch (e) {
        setError('Invalid QR Code format.');
      }
    };

    const onScanFailure = (err: any) => {
      // Typically just means no QR code in frame, ignore it.
    };

    scannerRef.current.render(onScanSuccess, onScanFailure);

    // Cleanup on unmount
    return () => {
      scannerRef.current?.clear().catch(() => {});
    };
  }, [router]);

  return (
    <div style={{ background: '#ffffff', borderRadius: '16px', padding: '1rem', color: '#000' }}>
      <div id="qr-reader" style={{ width: '100%', maxWidth: '500px', margin: '0 auto', borderRadius: '8px', overflow: 'hidden' }}></div>
      {error && <div style={{ color: 'red', marginTop: '1rem', fontWeight: 'bold' }}>{error}</div>}
      <style jsx global>{`
        #qr-reader__dashboard_section_csr span {
          color: #000 !important;
        }
        #qr-reader__dashboard_section_swaplink {
          color: #2563eb !important;
        }
      `}</style>
    </div>
  );
}
