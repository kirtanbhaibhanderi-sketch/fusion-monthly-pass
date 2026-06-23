export default function TermsPage() {
  return (
    <div className="container" style={{ padding: '4rem 2rem', color: 'white', maxWidth: '800px', margin: '0 auto' }}>
      <h1 className="title">Terms & Conditions</h1>
      <div className="glass-panel" style={{ padding: '2rem', lineHeight: '1.6' }}>
        <p>Last updated: June 2026</p>
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>1. Introduction</h2>
        <p>Welcome to Fusion Cinemas. By purchasing a VIP Monthly Pass, you agree to these terms and conditions.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>2. Pass Usage</h2>
        <p>The VIP Monthly Pass allows you to watch up to 4 movies per month. Passes are non-transferable and must only be used by the registered owner.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>3. Restrictions</h2>
        <p>Passes cannot be used for special events, private screenings, or 3D/IMAX showings unless explicitly stated otherwise.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>4. Payment</h2>
        <p>All payments are processed securely via Razorpay. The monthly subscription fee will be charged automatically unless cancelled.</p>
      </div>
    </div>
  );
}
