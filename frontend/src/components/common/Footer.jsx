import './Footer.css';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div>
          <p className="site-footer__brand">Aranya Dental Studio</p>
          <p className="site-footer__meta">
            Morning 10:00 AM – 1:00 PM · Evening 4:00 PM – 7:00 PM · IST (Asia/Kolkata)
          </p>
        </div>
        <p className="site-footer__note">
          30-minute reserved consultations · Booking window up to 14 days ahead
        </p>
      </div>
    </footer>
  );
}
