import { Link } from 'react-router-dom';

const COLS = [
  {
    title: 'Platform',
    links: [
      { label: 'Daily Briefing',  to: '/briefing'    },
      { label: 'Event-Risk Alerts', to: '/events'    },
      { label: 'Claim Checker',   to: '/claims'      },
      { label: 'Trade Ready',     to: '/trade-ready' },
      { label: 'API Docs',        href: '#'          },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About',          href: '#about'    },
      { label: 'Careers',        href: '#'         },
      { label: 'Press Kit',      href: '#'         },
      { label: 'Blog',           href: '#'         },
      { label: 'Contact',        href: '#contact'  },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms of Service', href: '#' },
      { label: 'Privacy Policy',   href: '#' },
      { label: 'Cookie Policy',    href: '#' },
      { label: 'Risk Disclosure',  href: '#' },
      { label: 'Compliance',       href: '#' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <div className="footer-grid">
          {/* Brand column */}
          <div>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none' }}>
              <span className="lp-nav-mark" style={{ width: 32, height: 32, fontSize: '0.85rem' }}>₿</span>
              <span style={{ fontSize: '1.1rem', fontWeight: 900, letterSpacing: '-0.03em', color: 'var(--text)' }}>
                Trade<span style={{ color: 'var(--amber)' }}>Truth</span>
              </span>
            </Link>
            <p className="footer-brand-desc">
              The trust layer for forex and crypto traders. Every output is backed by live web evidence
              from Olostep and AI analysis from Gemini — no hallucinated data, ever.
            </p>
            {/* Social links */}
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              {['✈️', '💬', '🐦', '📺'].map((icon, i) => (
                <a
                  key={i} href="#"
                  style={{
                    width: 34, height: 34, borderRadius: 'var(--r-sm)',
                    background: 'var(--surface-2)', border: '1px solid var(--border)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.9rem', textDecoration: 'none',
                    transition: 'border-color var(--t)',
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-2)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>

          {/* Nav columns */}
          {COLS.map(col => (
            <div key={col.title}>
              <div className="footer-col-title">{col.title}</div>
              <div className="footer-links">
                {col.links.map(link => (
                  link.to
                    ? <Link key={link.label} to={link.to} className="footer-link">{link.label}</Link>
                    : <a key={link.label} href={link.href} className="footer-link">{link.label}</a>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="footer-bottom">
          <div className="footer-status">
            <span className="footer-status-dot" />
            All Systems Operational
          </div>
          <div className="footer-legal">
            © {new Date().getFullYear()} TradeTruth. Built for the Olostep Hackathon.
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            {['Terms', 'Privacy', 'Cookies'].map(l => (
              <a key={l} href="#" className="footer-link" style={{ fontSize: '0.8rem' }}>{l}</a>
            ))}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="footer-disclaimer">
          <strong style={{ color: 'var(--text-2)' }}>Risk Warning:</strong> Trading digital assets and forex involves significant risk and is not appropriate for all investors.
          Past performance is not indicative of future results. TradeTruth is an educational platform and does not provide financial, investment, or trading advice.
          Always conduct your own due diligence. Never risk more than you can afford to lose.
        </div>
      </div>
    </footer>
  );
}
