import { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';

const NAV_LINKS = [
  { href: '#markets',  label: 'Markets'  },
  { href: '#about',    label: 'About'    },
  { href: '#features', label: 'Features' },
  { href: '#feedback', label: 'Feedback' },
  { href: '#contact',  label: 'Contact'  },
];

// Simulated BTC price that ticks every few seconds
function useBTCTicker() {
  const [price, setPrice] = useState(67_420.50);
  const [up,    setUp]    = useState(true);
  useEffect(() => {
    const id = setInterval(() => {
      setPrice(p => {
        const delta = (Math.random() - 0.49) * 80;
        setUp(delta >= 0);
        return parseFloat((p + delta).toFixed(2));
      });
    }, 3200);
    return () => clearInterval(id);
  }, []);
  return { price, up };
}

export default function Navbar() {
  const { price, up } = useBTCTicker();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function scrollTo(e, href) {
    e.preventDefault();
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <nav className="lp-nav" style={{ boxShadow: scrolled ? '0 1px 20px rgba(0,0,0,0.6)' : 'none' }}>
      {/* Brand */}
      <Link to="/" className="lp-nav-brand" style={{ textDecoration: 'none' }}>
        <span className="lp-nav-mark">₿</span>
        <span>Trade<span style={{ color: 'var(--amber)' }}>Truth</span></span>
      </Link>

      {/* Links */}
      <div className="lp-nav-links">
        {NAV_LINKS.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            className="lp-nav-link"
            onClick={e => scrollTo(e, href)}
          >
            {label}
          </a>
        ))}
      </div>

      {/* BTC Ticker pill */}
      <div className="lp-nav-ticker">
        <span style={{ color: 'var(--text-3)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.05em' }}>BTC</span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>${price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
        <span
          className="lp-nav-ticker-change"
          style={{ color: up ? 'var(--emerald)' : 'var(--red)' }}
        >
          {up ? '▲' : '▼'}
        </span>
      </div>

      {/* Actions */}
      <div className="lp-nav-actions">
        <NavLink to="/briefing" className="btn-ghost-sm">
          Log In
        </NavLink>
        <NavLink to="/claims" className="btn-amber">
          Start Trading
        </NavLink>
      </div>
    </nav>
  );
}
