export default function ContactPage() {
  return (
    <div className="container" style={{ padding: '4rem 2rem', color: 'white', maxWidth: '800px', margin: '0 auto' }}>
      <h1 className="title">Contact Us</h1>
      <div className="glass-panel" style={{ padding: '2rem', lineHeight: '1.6', textAlign: 'center' }}>
        <p style={{ marginBottom: '2rem' }}>We&apos;re here to help. If you have any questions about your VIP Monthly Pass, please reach out to us using the information below.</p>
        
        <div style={{ marginBottom: '1rem' }}>
          <strong>Email:</strong> support@fusioncinemas.com
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <strong>Phone:</strong> +91 98765 43210
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <strong>Address:</strong> Fusion Cinemas HQ, 123 Movie Lane, Cinema District, Mumbai, India
        </div>
      </div>
    </div>
  );
}
