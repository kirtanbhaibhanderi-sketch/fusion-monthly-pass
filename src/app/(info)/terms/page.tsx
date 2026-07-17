export default function TermsPage() {
  return (
    <div className="container terms-style-1">
      <h1 className="title">Terms & Conditions</h1>
      <div className="glass-panel terms-style-2">
        <p>Last updated: June 2026</p>
        <h2 className="terms-style-3">1. Introduction</h2>
        <p>Welcome to Fusion Cinemas. By purchasing a VIP Monthly Pass, you agree to these terms and conditions.</p>
        
        <h2 className="terms-style-4">2. Pass Usage & Restrictions</h2>
        <ul className="terms-style-5">
          <li>One booking per screening.</li>
          <li>Non-transferable and non-refundable.</li>
          <li>Fusion Cinemas reserves the right to revoke misuse without refund.</li>
          <li>Unused movie credits expire at month-end and do not roll over.</li>
        </ul>
        
        <h2 className="terms-style-6">4. Payment</h2>
        <p>All payments are processed securely via Razorpay. The monthly subscription fee will be charged automatically unless cancelled.</p>
      </div>
    </div>
  );
}
