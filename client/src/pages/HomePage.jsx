import { Link } from 'react-router-dom';

// ── Ticker tape data ──────────────────────────────────────────────
const TICKER_ITEMS = [
  { pair: 'EURUSD', val: '1.0842', change: '+0.12%', up: true  },
  { pair: 'XAUUSD', val: '2 341', change: '+0.47%', up: true  },
  { pair: 'BTCUSD', val: '67 420', change: '-1.23%', up: false },
  { pair: 'GBPUSD', val: '1.2714', change: '+0.08%', up: true  },
  { pair: 'USDJPY', val: '154.32', change: '+0.21%', up: true  },
  { pair: 'BTCUSD', val: '67 420', change: '-1.23%', up: false },
  { pair: 'EURUSD', val: '1.0842', change: '+0.12%', up: true  },
  { pair: 'XAUUSD', val: '2 341', change: '+0.47%', up: true  },
];

// ── Feature definitions ───────────────────────────────────────────
const FEATURES = [
  {
    icon: '📰',
    title: 'Daily Briefing',
    desc: 'Trends, speeches, events and breaking forex/crypto news from Forex Factory, ForexLive and FXStreet — with a full trader explanation for every item.',
    link: '/briefing',
    cta: 'Read today\'s briefing',
    color: 'var(--accent)',
    delay: '0s',
  },
  {
    icon: '⚡',
    title: 'Event-Risk Alerts',
    desc: 'Every upcoming high-impact event with a forex market forecast, crypto market forecast, impact score 1–10, danger window and a plain-English daily alert.',
    link: '/events',
    cta: 'View upcoming events',
    color: 'var(--red)',
    delay: '0.08s',
  },
  {
    icon: '🔍',
    title: 'Claim Checker',
    desc: 'Paste any trading signal or tip. Each claim is split apart, verified with live web evidence and given a verdict: supported, contradicted, speculation or red flag.',
    link: '/claims',
    cta: 'Check a signal now',
    color: 'var(--purple)',
    badge: 'HERO',
    delay: '0.16s',
  },
  {
    icon: '📊',
    title: 'Trade Ready',
    desc: 'Enter your trade setup. Get instant risk math (position size, risk %, P&L), code-checked preparation flags with fixed explanations, and a readiness verdict.',
    link: '/trade-ready',
    cta: 'Check my setup',
    color: 'var(--green)',
    delay: '0.24s',
  },
];

// ── Sub-components ────────────────────────────────────────────────

function TickerTape() {
  const doubled = [...TICKER_ITEMS, ...TICKER_ITEMS]; // seamless loop
  return (
    <div className="ticker-wrap">
      <div className="ticker-inner">
        {doubled.map((item, i) => (
          <span className="ticker-item" key={i}>
            <strong>{item.pair}</strong>
            <span>{item.val}</span>
            <span style={{ color: item.up ? '#6ee7b7' : '#fca5a5' }}>
              {item.change}
            </span>
            {i < doubled.length - 1 && <span className="ticker-sep">•</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function DemoCards() {
  return (
    <div className="home-hero-visual">
      {/* Main card — Claim Checker result */}
      <div className="demo-card demo-card-main">
        <div className="demo-card-label">Claim Checker</div>
        <div className="demo-card-verdict">
          <span className="demo-verdict-dot" style={{ background: 'var(--red)' }} />
          <span className="badge badge-red_flag" style={{ fontSize: '0.62rem' }}>Red Flag</span>
        </div>
        <p className="demo-card-text">"Guaranteed 95% accuracy profit signal"</p>
        <p className="demo-card-sub">🔍 2 sources checked · Confidence 94%</p>
      </div>

      {/* Secondary card — Event alert */}
      <div className="demo-card demo-card-secondary demo-card-b">
        <div className="demo-card-label">Event Alert</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
          <span className="badge badge-high" style={{ fontSize: '0.62rem' }}>High</span>
          <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>FOMC Rate Decision</span>
        </div>
        <p className="demo-card-sub">Impact 9/10 · in 3h 20m</p>
        <p style={{ fontSize: '0.75rem', color: 'var(--red)', fontWeight: 600, marginTop: '0.3rem' }}>
          ⚡ Avoid new USD positions
        </p>
      </div>

      {/* Background card — Trade Ready */}
      <div className="demo-card demo-card-bg">
        <div className="demo-card-label">Trade Ready</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
          <span className="badge badge-caution" style={{ fontSize: '0.62rem' }}>Caution</span>
        </div>
        <p className="demo-card-sub">Risk 2.4% · 2 flags</p>
      </div>
    </div>
  );
}

function FeatureCard({ feature }) {
  return (
    <Link
      to={feature.link}
      className="feature-card fade-up"
      style={{ animationDelay: feature.delay, '--card-color': feature.color }}
    >
      <span className="feature-card-icon">{feature.icon}</span>
      <h3 className="feature-card-title">
        {feature.title}
        {feature.badge && (
          <span className="nav-badge" style={{ marginLeft: 8, verticalAlign: 'middle' }}>{feature.badge}</span>
        )}
      </h3>
      <p className="feature-card-desc">{feature.desc}</p>
      <span className="feature-card-link">
        {feature.cta} <span>→</span>
      </span>
    </Link>
  );
}

// ── Main page ─────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <div>
      {/* ── Hero ───────────────────────────────────────────────────── */}
      <section className="home-hero">
        <div className="container-wide">
          <div className="home-hero-inner">
            {/* Left — text */}
            <div>
              <div className="home-hero-eyebrow">
                <span className="home-hero-eyebrow-dot" />
                Hackathon Edition · Olostep × Gemini
              </div>

              <h1 className="home-hero-title">
                The trust layer<br />
                for <em>forex &amp; crypto</em><br />
                traders
              </h1>

              <p className="home-hero-subtitle">
                Every claim backed by live web evidence. Every event with a market forecast.
                Every trade setup checked before you risk a dollar.
              </p>

              <div className="home-hero-actions">
                <Link to="/claims" className="btn btn-primary btn-xl">
                  🔍 Check a Signal
                </Link>
                <Link to="/briefing" className="btn btn-outline-accent btn-xl">
                  Read Today's Briefing
                </Link>
              </div>

              <div className="home-hero-trust">
                <span className="home-hero-trust-item">✓ Live Olostep evidence</span>
                <span style={{ color: 'var(--border-2)' }}>|</span>
                <span className="home-hero-trust-item">✓ Gemini 2.5 Flash analysis</span>
                <span style={{ color: 'var(--border-2)' }}>|</span>
                <span className="home-hero-trust-item">✓ No buy/sell advice</span>
              </div>
            </div>

            {/* Right — floating demo cards */}
            <DemoCards />
          </div>
        </div>
      </section>

      {/* ── Ticker tape ─────────────────────────────────────────────── */}
      <TickerTape />

      {/* ── Features ────────────────────────────────────────────────── */}
      <section className="home-section">
        <div className="container">
          <div className="home-section-label">What TradeTruth does</div>
          <h2 className="home-section-title">
            Four tools that keep you<br />
            <em>informed and protected</em>
          </h2>
          <p className="home-section-sub">
            Built on live web scraping (Olostep) and AI analysis (Gemini) so every output is
            grounded in real, citable evidence — not hallucinated guesses.
          </p>
          <div className="feature-grid">
            {FEATURES.map(f => <FeatureCard key={f.link} feature={f} />)}
          </div>
        </div>
      </section>

      {/* ── Stats ───────────────────────────────────────────────────── */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-grid">
            {[
              { num: '3', label: 'Live news sources scraped daily' },
              { num: '5', label: 'Verdict types — no vague answers' },
              { num: '10', label: 'Point impact score per event' },
              { num: '0', label: 'Buy/sell recommendations — ever' },
            ].map(({ num, label }) => (
              <div key={label} className="fade-up">
                <div className="stat-big-num">{num}</div>
                <div className="stat-big-label">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────── */}
      <section className="home-section">
        <div className="container">
          <div className="home-section-label">How it works</div>
          <h2 className="home-section-title">
            From raw signal to<br />
            <em>verified verdict</em> in seconds
          </h2>
          <div className="steps-row">
            {[
              { n: '1', title: 'You paste a signal', desc: 'Drop any trading tip, signal group message or market claim into the Claim Checker.' },
              { n: '2', title: 'We fetch live evidence', desc: 'Olostep searches the web in real time. Each factual claim gets its own evidence search.' },
              { n: '3', title: 'Gemini issues verdicts', desc: 'Supported, Contradicted, Speculation, or Red Flag — with a confidence score and full reasoning.' },
            ].map(step => (
              <div className="step-item fade-up" key={step.n}>
                <div className="step-num">{step.n}</div>
                <h4 className="step-title">{step.title}</h4>
                <p className="step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────── */}
      <section className="home-cta">
        <div className="container">
          <h2 className="home-cta-title">
            Ready to trade with<br />evidence, not rumour?
          </h2>
          <p className="home-cta-sub">
            Paste the next signal you receive into Claim Checker and see what live web
            evidence actually says about every claim.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/claims" className="btn btn-primary btn-xl">
              🔍 Check a Signal Now
            </Link>
            <Link to="/events" className="btn btn-ghost btn-xl">
              View Event Alerts
            </Link>
          </div>
          <p className="home-cta-disclaimer">
            Educational tool — not financial advice. Never risk more than you can afford to lose.
          </p>
        </div>
      </section>
    </div>
  );
}
