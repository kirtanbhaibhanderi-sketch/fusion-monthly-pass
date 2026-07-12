export default function PrivacyPage() {
  return (
    <div className="container" style={{ padding: '4rem 2rem', color: 'white', maxWidth: '800px', margin: '0 auto' }}>
      <h1 className="title">Privacy Policy</h1>
      <div className="glass-panel" style={{ padding: '2rem', lineHeight: '1.6' }}>
        <p>Last updated: June 2026</p>
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>1. Information We Collect</h2>
        <p>We collect your name, email address, phone number, and date of birth when you register for a VIP Monthly Pass.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>2. How We Use Your Information</h2>
        <p>Your information is used solely to issue and manage your digital pass, communicate important updates, and verify your identity at the cinema.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>3. Data Security</h2>
        <p>We implement industry-standard security measures to protect your personal data. Payment information is securely handled by our payment gateway, Razorpay, and is not stored on our servers.</p>
      </div>
    </div>
  );
}
