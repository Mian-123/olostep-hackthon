import { NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/',            label: 'Home',         end: true  },
  { to: '/briefing',    label: 'Briefing',      end: false },
  { to: '/events',      label: 'Event Risk',    end: false },
  { to: '/claims',      label: 'Claim Checker', end: false, badge: 'HERO' },
  { to: '/trade-ready', label: 'Trade Ready',   end: false },
];

export default function Nav() {
  return (
    <nav className="lp-nav">
      <NavLink to="/" className="lp-nav-brand" style={{ textDecoration: 'none', color: 'var(--text)' }}>
        <span className="lp-nav-mark">₿</span>
        Trade<span style={{ color: 'var(--amber)' }}>Truth</span>
      </NavLink>
      <div className="lp-nav-links">
        {LINKS.map(({ to, label, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `lp-nav-link${isActive ? ' active' : ''}`}
          >
            {label}
            {badge && (
              <span style={{
                display: 'inline-block', fontSize: '0.58rem', fontWeight: 800,
                padding: '1px 5px', borderRadius: 999,
                background: 'var(--amber)', color: '#090A0F',
                marginLeft: 5, verticalAlign: 'middle',
              }}>
                {badge}
              </span>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
