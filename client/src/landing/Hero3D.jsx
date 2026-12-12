import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// ── Candlestick backdrop canvas ───────────────────────────────────
function CandlestickCanvas() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    function resize() {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    // Generate fake OHLC candles
    const candles = [];
    let price = 67000;
    for (let i = 0; i < 80; i++) {
      const open  = price;
      const close = price + (Math.random() - 0.48) * 600;
      const high  = Math.max(open, close) + Math.random() * 300;
      const low   = Math.min(open, close) - Math.random() * 300;
      candles.push({ open, close, high, low });
      price = close;
    }

    let t = 0;
    function draw() {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const prices = candles.flatMap(c => [c.high, c.low]);
      const minP = Math.min(...prices);
      const maxP = Math.max(...prices);
      const range = maxP - minP || 1;

      const candleW = W / candles.length;
      const bodyW   = Math.max(2, candleW * 0.55);

      // Grid lines
      ctx.strokeStyle = 'rgba(247,147,26,0.04)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 6; g++) {
        const y = (g / 6) * H;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      for (let g = 0; g <= 10; g++) {
        const x = (g / 10) * W;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }

      candles.forEach((c, i) => {
        const x    = i * candleW + candleW / 2;
        const yH   = H - ((c.high  - minP) / range) * H * 0.8 - H * 0.1;
        const yL   = H - ((c.low   - minP) / range) * H * 0.8 - H * 0.1;
        const yO   = H - ((c.open  - minP) / range) * H * 0.8 - H * 0.1;
        const yC   = H - ((c.close - minP) / range) * H * 0.8 - H * 0.1;
        const bull = c.close >= c.open;
        const alpha = 0.07 + 0.03 * Math.sin(t * 0.02 + i * 0.3);

        ctx.strokeStyle = bull
          ? `rgba(0,230,118,${alpha})`
          : `rgba(255,77,77,${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, yH); ctx.lineTo(x, yL); ctx.stroke();

        ctx.fillStyle = bull
          ? `rgba(0,230,118,${alpha})`
          : `rgba(255,77,77,${alpha})`;
        const bodyTop = Math.min(yO, yC);
        const bodyH   = Math.max(2, Math.abs(yC - yO));
        ctx.fillRect(x - bodyW / 2, bodyTop, bodyW, bodyH);
      });

      // Animated price line
      ctx.strokeStyle = `rgba(247,147,26,0.12)`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      candles.forEach((c, i) => {
        const x = i * candleW + candleW / 2;
        const y = H - ((c.close - minP) / range) * H * 0.8 - H * 0.1;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      t++;
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  );
}

// ── CSS 3D Bitcoin Coin ───────────────────────────────────────────
function BitcoinCoin({ tiltX, tiltY }) {
  return (
    <div
      style={{
        perspective: '800px',
        perspectiveOrigin: '50% 50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: '100%', height: '100%',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 240, height: 240,
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
          transition: 'transform 0.1s ease-out',
          animation: 'floatCoin 10s linear infinite',
        }}
      >
        {/* Halo glow */}
        <div className="coin-halo" />
        {/* Orbit rings */}
        <div className="coin-orbit" />
        <div className="coin-orbit-2" />

        {/* Front face */}
        <div className="coin-face" style={{ position: 'absolute', inset: 0, borderRadius: '50%' }}>
          <div className="coin-rim" />
          <div className="coin-light" />
          <span className="coin-symbol">₿</span>
        </div>

        {/* Back face */}
        <div className="coin-back" style={{ position: 'absolute', inset: 0, borderRadius: '50%' }}>
          <span style={{ fontSize: '1rem', color: 'rgba(255,200,80,0.6)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
            BITCOIN
          </span>
        </div>

        {/* Floor shadow */}
        <div className="coin-shadow" />
      </div>
    </div>
  );
}

// ── Main Hero ─────────────────────────────────────────────────────
export default function Hero3D() {
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    function onMove(e) {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width  / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      setTilt({ x: -dy * 12, y: dx * 12 });
    }
    function onLeave() { setTilt({ x: 0, y: 0 }); }
    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => { el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseleave', onLeave); };
  }, []);

  return (
    <section className="lp-hero" id="hero">
      {/* Grid overlay */}
      <div className="hero-grid" />
      {/* Candlestick canvas */}
      <CandlestickCanvas />

      <div className="lp-container" style={{ width: '100%' }}>
        <div className="lp-hero-inner">

          {/* ── Left ── */}
          <div>
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-dot" />
              Institutional-grade · Zero-compromise security
            </div>

            <h1 className="hero-title">
              Execute at<br />
              <span className="hero-title-accent">Machine Speed.</span><br />
              <span className="hero-title-dim">Trade with Truth.</span>
            </h1>

            <p className="hero-subtitle">
              The only platform that combines sub-15ms order execution with live evidence-backed
              market intelligence — so every trade you make is grounded in verified data, not rumour.
            </p>

            <div className="hero-actions">
              <Link to="/claims" className="btn-amber-lg">
                Launch Terminal →
              </Link>
              <Link to="/briefing" className="btn-outline-lg">
                View Briefing
              </Link>
            </div>

            {/* Stats strip */}
            <div className="hero-stats-strip">
              <div className="hero-stat-item">
                <div className="hero-stat-val amber mono">$4.2B</div>
                <div className="hero-stat-label">24h Volume</div>
              </div>
              <div className="hero-stat-item">
                <div className="hero-stat-val emerald mono">0.01%</div>
                <div className="hero-stat-label">Maker Fee</div>
              </div>
              <div className="hero-stat-item">
                <div className="hero-stat-val mono">&lt;15ms</div>
                <div className="hero-stat-label">Order Latency</div>
              </div>
              <div className="hero-stat-item">
                <div className="hero-stat-val mono">99.98%</div>
                <div className="hero-stat-label">Uptime SLA</div>
              </div>
            </div>
          </div>

          {/* ── Right: 3D Stage ── */}
          <div className="hero-3d-stage" ref={stageRef}>
            <BitcoinCoin tiltX={tilt.x} tiltY={tilt.y} />

            {/* Floating stat badges */}
            <div style={{
              position: 'absolute', top: '8%', right: '0%',
              background: 'var(--surface)', border: '1px solid var(--border-2)',
              borderRadius: 'var(--r-lg)', padding: '0.75rem 1rem',
              animation: 'fadeUp 0.6s ease 0.5s both',
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
              minWidth: 160,
            }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>BTC / USD</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 600, color: 'var(--text)' }}>$67,420.50</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--emerald)', fontWeight: 600, marginTop: 2 }}>▲ +2.34%</div>
            </div>

            <div style={{
              position: 'absolute', bottom: '12%', left: '0%',
              background: 'var(--surface)', border: '1px solid var(--border-2)',
              borderRadius: 'var(--r-lg)', padding: '0.75rem 1rem',
              animation: 'fadeUp 0.6s ease 0.7s both',
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
              minWidth: 150,
            }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>Claim Verified</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--emerald)', display: 'inline-block', flexShrink: 0 }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--emerald)' }}>Supported</span>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-3)', marginTop: 2 }}>Confidence: 91%</div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
