export default function TermsPage() {
  return (
    <div className="container" style={{ padding: '4rem 2rem', color: 'white', maxWidth: '800px', margin: '0 auto' }}>
      <h1 className="title">Terms & Conditions</h1>
      <div className="glass-panel" style={{ padding: '2rem', lineHeight: '1.6' }}>
        <p>Last updated: June 2026</p>
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>1. Introduction</h2>
        <p>Welcome to Fusion Cinemas. By purchasing a VIP Monthly Pass, you agree to these terms and conditions.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>2. Pass Usage & Restrictions</h2>
        <ul style={{ paddingLeft: '1.5rem', lineHeight: '1.8' }}>
          <li>One booking per screening.</li>
          <li>Non-transferable and non-refundable.</li>
          <li>Fusion Cinemas reserves the right to revoke misuse without refund.</li>
          <li>Unused movie credits expire at month-end and do not roll over.</li>
        </ul>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>4. Payment</h2>
        <p>All payments are processed securely via Razorpay. The monthly subscription fee will be charged automatically unless cancelled.</p>
      </div>
    </div>
  );
}
