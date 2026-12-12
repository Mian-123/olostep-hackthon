// ── SVG line-art illustrations ────────────────────────────────────

function ShieldSVG() {
  return (
    <svg viewBox="0 0 120 56" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 56 }}>
      <path d="M20 44 L60 8 L100 44" stroke="rgba(247,147,26,0.3)" strokeWidth="1" fill="none" />
      <path d="M28 44 L60 16 L92 44" stroke="rgba(247,147,26,0.5)" strokeWidth="1" fill="none" />
      <circle cx="60" cy="32" r="12" stroke="rgba(247,147,26,0.6)" strokeWidth="1.5" fill="rgba(247,147,26,0.05)" />
      <path d="M54 32 L58 36 L67 27" stroke="#F7931A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {[0,1,2,3,4,5,6,7,8].map(i => (
        <circle key={i} cx={10 + i * 12} cy={50} r="1" fill="rgba(247,147,26,0.3)" />
      ))}
    </svg>
  );
}

function LiquiditySVG() {
  return (
    <svg viewBox="0 0 120 56" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 56 }}>
      {[55,45,52,42,58,48,38,44,50,46,54,40].map((h, i) => (
        <rect key={i} x={4 + i * 9.5} y={56 - h} width={7} height={h}
          fill={h > 50 ? 'rgba(0,230,118,0.4)' : h > 44 ? 'rgba(0,230,118,0.25)' : 'rgba(0,230,118,0.12)'}
          rx="2"
        />
      ))}
      <line x1="0" y1="28" x2="120" y2="28" stroke="rgba(0,230,118,0.15)" strokeWidth="1" strokeDasharray="4 4" />
    </svg>
  );
}

function LatencySVG() {
  return (
    <svg viewBox="0 0 120 56" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 56 }}>
      <path d="M4 48 Q20 44 30 20 Q40 4 55 10 Q70 16 80 8 Q95 2 116 6"
        stroke="rgba(0,230,118,0.6)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M4 48 Q20 44 30 20 Q40 4 55 10 Q70 16 80 8 Q95 2 116 6 L116 56 L4 56 Z"
        fill="url(#lg1)" />
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(0,230,118,0.12)" />
          <stop offset="100%" stopColor="rgba(0,230,118,0)" />
        </linearGradient>
      </defs>
      <circle cx="80" cy="8" r="4" fill="#00E676" />
      <line x1="80" y1="8" x2="80" y2="56" stroke="rgba(0,230,118,0.2)" strokeWidth="1" strokeDasharray="3 3" />
      <text x="82" y="20" fill="rgba(0,230,118,0.7)" fontSize="8" fontFamily="JetBrains Mono, monospace">&lt;15ms</text>
    </svg>
  );
}

function UptimeSVG() {
  return (
    <svg viewBox="0 0 200 56" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 56 }}>
      {Array.from({ length: 52 }, (_, i) => {
        const down = i === 18 || i === 19;
        return (
          <rect key={i} x={i * 3.7 + 2} y={down ? 24 : 16} width={3} height={down ? 16 : 32}
            rx="1.5"
            fill={down ? 'rgba(255,77,77,0.6)' : 'rgba(0,230,118,0.5)'}
          />
        );
      })}
      <text x="2" y="52" fill="rgba(255,255,255,0.2)" fontSize="7" fontFamily="JetBrains Mono, monospace">
        Last 90 days — 99.98% uptime
      </text>
    </svg>
  );
}

// ── Bento cards ───────────────────────────────────────────────────

export default function AboutBento() {
  return (
    <section className="lp-section" id="about">
      <div className="lp-container">
        <div className="lp-section-eyebrow">⬡ Core Infrastructure</div>
        <h2 className="lp-section-title">
          Built for institutions.<br />Open to everyone.
        </h2>
        <p className="lp-section-sub">
          Every component of our stack is engineered to the same standards as tier-1 prime brokerage
          infrastructure — without the exclusivity.
        </p>

        <div className="bento-grid">

          {/* Card 1 — Non-custodial security (wide) */}
          <div className="bento-card bento-1" style={{ borderTop: '2px solid var(--amber)' }}>
            <div className="bento-icon" style={{ background: 'var(--amber-dim)' }}>🔐</div>
            <div className="bento-label">Security Model</div>
            <h3 className="bento-title">Non-Custodial, Always</h3>
            <p className="bento-desc">
              Your private keys never touch our servers. We use threshold signature schemes (TSS) and
              multi-party computation (MPC) wallets so assets remain in your control even during order execution.
              Cold storage for 98% of reserves, hot wallets insured up to $250M.
            </p>
            <div className="bento-art"><ShieldSVG /></div>
            <div className="bento-metric">
              <div className="bento-metric-item">
                <div className="bento-metric-val">$250M</div>
                <div className="bento-metric-lbl">Insurance cover</div>
              </div>
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: 'var(--emerald)' }}>SOC 2</div>
                <div className="bento-metric-lbl">Type II certified</div>
              </div>
              <div className="bento-metric-item">
                <div className="bento-metric-val">0</div>
                <div className="bento-metric-lbl">Hacks to date</div>
              </div>
            </div>
          </div>

          {/* Card 2 — Deep liquidity (narrow) */}
          <div className="bento-card bento-2" style={{ borderTop: '2px solid var(--emerald)' }}>
            <div className="bento-icon" style={{ background: 'var(--emerald-dim)' }}>⬡</div>
            <div className="bento-label">Liquidity Engine</div>
            <h3 className="bento-title">Deep Order Books</h3>
            <p className="bento-desc">
              Aggregated liquidity from 14 tier-1 market makers via our proprietary smart order
              routing (SOR) engine. Average spread on BTC-USD: 0.3 bps.
            </p>
            <div className="bento-art"><LiquiditySVG /></div>
            <div className="bento-metric">
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: 'var(--emerald)' }}>14</div>
                <div className="bento-metric-lbl">Market makers</div>
              </div>
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: 'var(--emerald)' }}>0.3bps</div>
                <div className="bento-metric-lbl">BTC-USD spread</div>
              </div>
            </div>
          </div>

          {/* Card 3 — Latency (narrow) */}
          <div className="bento-card bento-3" style={{ borderTop: '2px solid #3B82F6' }}>
            <div className="bento-icon" style={{ background: 'rgba(59,130,246,0.1)' }}>⚡</div>
            <div className="bento-label">Matching Engine</div>
            <h3 className="bento-title">Sub-15ms Execution</h3>
            <p className="bento-desc">
              Co-located matching engine in Equinix NY4 and LD4 data centres.
              FPGA-accelerated order processing handles 1.2M orders/sec at peak.
            </p>
            <div className="bento-art"><LatencySVG /></div>
            <div className="bento-metric">
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: '#3B82F6' }}>&lt;15ms</div>
                <div className="bento-metric-lbl">P99 latency</div>
              </div>
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: '#3B82F6' }}>1.2M</div>
                <div className="bento-metric-lbl">Orders/sec</div>
              </div>
            </div>
          </div>

          {/* Card 4 — Uptime (wide) */}
          <div className="bento-card bento-4" style={{ borderTop: '2px solid #8B5CF6' }}>
            <div className="bento-icon" style={{ background: 'rgba(139,92,246,0.1)' }}>📡</div>
            <div className="bento-label">Availability</div>
            <h3 className="bento-title">Zero-Downtime Architecture</h3>
            <p className="bento-desc">
              Active-active deployment across 3 geographic regions with automatic failover
              in &lt;200ms. Rolling updates with zero-downtime deploys mean you never miss
              a market opportunity during maintenance.
            </p>
            <div className="bento-art"><UptimeSVG /></div>
            <div className="bento-metric">
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: '#8B5CF6' }}>99.98%</div>
                <div className="bento-metric-lbl">Uptime SLA</div>
              </div>
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: '#8B5CF6' }}>3</div>
                <div className="bento-metric-lbl">Active regions</div>
              </div>
              <div className="bento-metric-item">
                <div className="bento-metric-val" style={{ color: '#8B5CF6' }}>&lt;200ms</div>
                <div className="bento-metric-lbl">Failover time</div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
