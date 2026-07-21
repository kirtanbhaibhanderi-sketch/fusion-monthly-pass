export default function ContactPage() {
  return (
    <div className="container contact-style-1">
      <h1 className="title">Contact Us</h1>
      <div className="glass-panel contact-style-2">
        <p className="contact-style-3">
          {process.env.NEXT_PUBLIC_SUPPORT_MESSAGE || "We're here to help. If you have any questions, please reach out to us."}
        </p>
        
        <div className="contact-style-4">
          <strong>Email:</strong> {process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@fusioncinemas.com'}
        </div>
        <div className="contact-style-5">
          <strong>Phone:</strong> {process.env.NEXT_PUBLIC_SUPPORT_PHONE || '+91 0000000000'}
        </div>
        <div className="contact-style-6">
          <strong>Address:</strong> {process.env.NEXT_PUBLIC_SUPPORT_ADDRESS || 'Fusion Cinemas, HQ'}
        </div>
      </div>
    </div>
  );
}
