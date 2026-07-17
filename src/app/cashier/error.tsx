'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("CASHIER PAGE CRASHED:", error);
  }, [error]);

  return (
    <div className="error-style-1">
      <h2 className="error-style-2">Something went wrong in the Cashier Portal!</h2>
      <div className="error-style-3">
        <strong>Error Message:</strong> {error.message}
      </div>
      <div className="error-style-4">
        <strong>Stack Trace:</strong><br />
        {error.stack}
      </div>
      <button
        onClick={() => reset()} className="error-style-5"
      >
        Try again
      </button>
    </div>
  );
}
