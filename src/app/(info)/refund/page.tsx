export default function RefundPage() {
  return (
    <div className="container" style={{ padding: '4rem 2rem', color: 'white', maxWidth: '800px', margin: '0 auto' }}>
      <h1 className="title">Refund and Cancellation Policy</h1>
      <div className="glass-panel" style={{ padding: '2rem', lineHeight: '1.6' }}>
        <p>Last updated: June 2026</p>
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>1. Cancellation</h2>
        <p>You may cancel your VIP Monthly Pass subscription at any time. Cancellation will take effect at the end of the current billing cycle.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>2. Refunds</h2>
        <p>We do not offer refunds for partial months or unused passes. If you cancel your subscription, you will continue to have access to your benefits until the end of your prepaid period.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>3. Accidental Charges</h2>
        <p>If you believe you were charged in error, please contact our support team within 7 days of the charge for an investigation and potential refund.</p>
      </div>
    </div>
  );
}
