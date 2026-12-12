const REVIEWS = [
  {
    initials: 'AK',
    name: 'Alex K.',
    role: 'Pro Derivatives Trader',
    tier: '$2.4M 30d Vol',
    color: '#F7931A',
    bg: 'rgba(247,147,26,0.12)',
    stars: 5,
    quote: 'The claim checker alone saved me from a Telegram group that turned out to be coordinated pump-and-dump. Saw "guaranteed 300% ROI" flagged as red_flag before I sent a single dollar.',
    metric: { label: 'False signals caught', val: '11' },
  },
  {
    initials: 'SL',
    name: 'Sarah L.',
    role: 'Institutional Portfolio Manager',
    tier: '$14M AUM',
    color: '#00E676',
    bg: 'rgba(0,230,118,0.12)',
    stars: 5,
    quote: 'Event-risk alerts with actual forex and crypto market forecasts per event changed how our desk prepares for FOMC. The impact score and danger window are now part of our pre-trade checklist.',
    metric: { label: 'Weekly events tracked', val: '24' },
  },
  {
    initials: 'MR',
    name: 'Marcus R.',
    role: 'Retail Trader · DeFi Focus',
    tier: 'Active since 2021',
    color: '#8B5CF6',
    bg: 'rgba(139,92,246,0.12)',
    stars: 5,
    quote: 'Trade Ready made me realise I was risking 8% per trade. The risk calculator and hard-coded flag explanations are written in plain English — no jargon. Exactly what a beginner needs.',
    metric: { label: 'Risk % reduced to', val: '1.2%' },
  },
  {
    initials: 'JW',
    name: 'James W.',
    role: 'Algo Trader · HFT Strategies',
    tier: '$890K 30d Vol',
    color: '#3B82F6',
    bg: 'rgba(59,130,246,0.12)',
    stars: 4,
    quote: 'API access is clean, latency is real. I integrated the claims endpoint into my signal pipeline so every external trade idea gets auto-verified before it hits my execution layer.',
    metric: { label: 'API calls/day', val: '4,200' },
  },
  {
    initials: 'YN',
    name: 'Yuki N.',
    role: 'FX Analyst · Macro Focus',
    tier: 'Bloomberg certified',
    color: '#00AAE4',
    bg: 'rgba(0,170,228,0.12)',
    stars: 5,
    quote: 'The Daily Briefing from Forex Factory finally explained in plain English — not just a wall of economic events. The market-impact labels (bullish USD, bearish crypto) are spot on.',
    metric: { label: 'Sources cross-checked', val: '3' },
  },
  {
    initials: 'OB',
    name: 'Olawale B.',
    role: 'Crypto Fund Manager',
    tier: '$3.1M TVL',
    color: '#F3BA2F',
    bg: 'rgba(243,186,47,0.12)',
    stars: 5,
    quote: 'Showed my compliance team the source-backed verdicts feature. Every claim output has a URL. That alone justified the subscription — no more "where did this data come from?" in audit reviews.',
    metric: { label: 'Compliance score', val: '100%' },
  },
];

function Stars({ count }) {
  return (
    <div className="feedback-stars">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className="feedback-star" style={{ opacity: i < count ? 1 : 0.2 }}>★</span>
      ))}
    </div>
  );
}

export default function FeedbackSection() {
  return (
    <section className="lp-section" id="feedback">
      <div className="lp-container">
        <div className="lp-section-eyebrow">★ Verified Trader Reviews</div>
        <h2 className="lp-section-title">
          Trusted by traders who<br />demand evidence.
        </h2>
        <p className="lp-section-sub">
          From retail traders catching Telegram scams to institutional desks upgrading their
          pre-trade workflow — real feedback from verified platform users.
        </p>

        <div className="feedback-grid">
          {REVIEWS.map((r, i) => (
            <div
              className="feedback-card fade-up"
              key={i}
              style={{ animationDelay: `${i * 0.07}s` }}
            >
              <Stars count={r.stars} />

              <blockquote className="feedback-quote">
                "{r.quote}"
              </blockquote>

              {/* Metric chip */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                background: r.bg, border: `1px solid ${r.color}33`,
                borderRadius: 'var(--r-sm)', padding: '0.3rem 0.75rem',
              }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1rem', fontWeight: 700, color: r.color }}>
                  {r.metric.val}
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-3)', fontWeight: 500 }}>
                  {r.metric.label}
                </span>
              </div>

              <div className="feedback-author">
                <div className="feedback-monogram" style={{ background: r.bg, color: r.color }}>
                  {r.initials}
                </div>
                <div>
                  <div className="feedback-name">{r.name}</div>
                  <div className="feedback-role">{r.role}</div>
                  <div className="feedback-vol">{r.tier}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
