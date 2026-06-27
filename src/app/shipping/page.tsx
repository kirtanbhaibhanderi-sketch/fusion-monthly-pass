export default function ShippingPage() {
  return (
    <div className="container" style={{ padding: '4rem 2rem', color: 'white', maxWidth: '800px', margin: '0 auto' }}>
      <h1 className="title">Shipping & Delivery Policy</h1>
      <div className="glass-panel" style={{ padding: '2rem', lineHeight: '1.6' }}>
        <p>Last updated: June 2026</p>
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>1. Delivery of Digital Goods</h2>
        <p>Fusion Cinemas provides exclusively digital products (VIP Monthly Passes). There is no physical shipping of any goods.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>2. Delivery Timeline</h2>
        <p>Upon successful payment confirmation, your digital VIP Monthly Pass is generated instantly. You will be automatically redirected to your live pass URL within seconds.</p>
        
        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>3. Accessing Your Pass</h2>
        <p>Your digital pass can be accessed via the unique URL provided instantly after checkout. We recommend saving the URL or saving the pass to your mobile device&apos;s home screen for easy access at the box office.</p>

        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>4. Issues with Delivery</h2>
        <p>If you have completed your payment but did not receive access to your digital pass, please contact our support team immediately with your transaction ID.</p>
      </div>
    </div>
  );
}
