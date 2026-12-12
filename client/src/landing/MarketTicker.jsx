import { useState, useEffect, useRef } from 'react';

// ── Mock data ─────────────────────────────────────────────────────
const ASSETS = [
  { id: 'btc',  name: 'Bitcoin',  tick: 'BTC',  price: 67420.50, change: +2.34, vol: '28.4B', mcap: '1.32T', color: '#F7931A', bg: 'rgba(247,147,26,0.12)' },
  { id: 'eth',  name: 'Ethereum', tick: 'ETH',  price: 3512.80,  change: +1.87, vol: '14.2B', mcap: '422B',  color: '#627EEA', bg: 'rgba(98,126,234,0.12)' },
  { id: 'sol',  name: 'Solana',   tick: 'SOL',  price: 178.45,   change: -0.93, vol: '3.1B',  mcap: '82B',   color: '#9945FF', bg: 'rgba(153,69,255,0.12)' },
  { id: 'usdt', name: 'Tether',   tick: 'USDT', price: 1.0001,   change: +0.01, vol: '52.1B', mcap: '114B',  color: '#26A17B', bg: 'rgba(38,161,123,0.12)' },
  { id: 'bnb',  name: 'BNB',      tick: 'BNB',  price: 594.30,   change: +3.12, vol: '1.8B',  mcap: '86B',   color: '#F3BA2F', bg: 'rgba(243,186,47,0.12)' },
  { id: 'xrp',  name: 'XRP',      tick: 'XRP',  price: 0.5842,   change: -1.44, vol: '2.4B',  mcap: '32B',   color: '#00AAE4', bg: 'rgba(0,170,228,0.12)' },
];

// ── Sparkline SVG ─────────────────────────────────────────────────
function Sparkline({ data, up }) {
  const W = 60; const H = 28;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((v - min) / range) * H * 0.85 - H * 0.075;
    return `${x},${y}`;
  }).join(' ');
  const color = up ? '#00E676' : '#FF4D4D';
  const fill  = up ? 'rgba(0,230,118,0.08)' : 'rgba(255,77,77,0.08)';
  const areaClose = `${W},${H} 0,${H}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ticker-sparkline" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`sg-${up}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`${pts} ${areaClose}`} fill={fill} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

// ── Hook: generate jittering price data ───────────────────────────
function useLivePrices(initial) {
  const [assets, setAssets] = useState(() =>
    initial.map(a => ({
      ...a,
      sparkData: Array.from({ length: 20 }, (_, i) => a.price * (1 + (Math.sin(i * 0.5) * 0.008 + (Math.random() - 0.5) * 0.006))),
    }))
  );
  useEffect(() => {
    const id = setInterval(() => {
      setAssets(prev => prev.map(a => {
        const delta  = (Math.random() - 0.495) * a.price * 0.001;
        const newP   = parseFloat((a.price + delta).toFixed(a.price > 10 ? 2 : 4));
        const newData = [...a.sparkData.slice(1), newP];
        const chg    = parseFloat((a.change + (Math.random() - 0.5) * 0.05).toFixed(2));
        return { ...a, price: newP, sparkData: newData, change: chg };
      }));
    }, 1800);
    return () => clearInterval(id);
  }, []);
  return assets;
}

// ── Ticker strip ──────────────────────────────────────────────────
function TickerStrip({ assets }) {
  const doubled = [...assets, ...assets];
  return (
    <div className="lp-ticker">
      <div className="ticker-scroll">
        {doubled.map((a, i) => (
          <span className="ticker-item" key={i}>
            <span className="ticker-name">{a.tick}</span>
            <span className="ticker-price">
              {a.price > 10
                ? `$${a.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                : `$${a.price.toFixed(4)}`}
            </span>
            <span className={`ticker-change ${a.change >= 0 ? 'up' : 'down'}`}>
              {a.change >= 0 ? '+' : ''}{a.change.toFixed(2)}%
            </span>
            <Sparkline data={a.sparkData} up={a.change >= 0} />
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Market table ──────────────────────────────────────────────────
function MarketTable({ assets }) {
  return (
    <div className="market-table-wrap" id="markets">
      <div className="lp-container">
        <div style={{ padding: '2.5rem 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: '0.3rem' }}>
                Live Markets
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text)' }}>
                Top Assets
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--emerald)', fontFamily: 'var(--font-mono)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--emerald)', display: 'inline-block', animation: 'pulse 2s infinite' }} />
              Live Prices
            </div>
          </div>

          <table className="market-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Asset</th>
                <th>Price</th>
                <th>24h Change</th>
                <th>24h Volume</th>
                <th>Market Cap</th>
                <th>Chart</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a, i) => (
                <tr key={a.id}>
                  <td style={{ color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>{i + 1}</td>
                  <td>
                    <div className="asset-cell">
                      <div className="asset-icon" style={{ background: a.bg, color: a.color }}>
                        {a.tick.slice(0, 1)}
                      </div>
                      <div>
                        <div className="asset-name">{a.name}</div>
                        <div className="asset-tick">{a.tick}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text)', fontWeight: 600 }}>
                    {a.price > 10
                      ? `$${a.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                      : `$${a.price.toFixed(4)}`}
                  </td>
                  <td>
                    <span
                      className={`ticker-change ${a.change >= 0 ? 'up' : 'down'}`}
                      style={{ fontSize: '0.84rem' }}
                    >
                      {a.change >= 0 ? '+' : ''}{a.change.toFixed(2)}%
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-2)' }}>${a.vol}</td>
                  <td style={{ color: 'var(--text-2)' }}>${a.mcap}</td>
                  <td><Sparkline data={a.sparkData} up={a.change >= 0} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Combined export ───────────────────────────────────────────────
export default function MarketTicker() {
  const assets = useLivePrices(ASSETS);
  return (
    <>
      <TickerStrip assets={assets} />
      <MarketTable assets={assets} />
    </>
  );
}
