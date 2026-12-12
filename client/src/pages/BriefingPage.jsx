import { useEffect, useState } from 'react';
import { fetchBriefing } from '../api.js';
import Disclaimer    from '../components/Disclaimer.jsx';
import ErrorMessage  from '../components/ErrorMessage.jsx';
import SkeletonCards from '../components/SkeletonCards.jsx';

// ── constants ─────────────────────────────────────────────────────────────────

const INST_STYLES = {
  XAUUSD: { color: '#f5b800', bg: 'rgba(245,184,0,0.1)',   border: 'rgba(245,184,0,0.3)'   },
  EURUSD: { color: '#5b7fff', bg: 'rgba(91,127,255,0.1)',  border: 'rgba(91,127,255,0.3)'  },
  BTCUSD: { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.3)' },
  GBPUSD: { color: '#00d4a0', bg: 'rgba(0,212,160,0.1)',   border: 'rgba(0,212,160,0.3)'   },
  USDJPY: { color: '#ff4d6d', bg: 'rgba(255,77,109,0.1)',  border: 'rgba(255,77,109,0.3)'  },
};

const CATEGORY_META = {
  trend:   { icon: '📈', label: 'Trend',   color: 'var(--cyan)'    },
  speech:  { icon: '🎤', label: 'Speech',  color: 'var(--purple)'  },
  event:   { icon: '📅', label: 'Event',   color: 'var(--yellow)'  },
  news:    { icon: '📰', label: 'News',    color: 'var(--accent-3)' },
  crypto:  { icon: '₿',  label: 'Crypto',  color: 'var(--purple)'  },
};

const LABEL_META = {
  fact:        { icon: '📌', label: 'Fact'        },
  expectation: { icon: '🔮', label: 'Expectation' },
  opinion:     { icon: '💬', label: 'Opinion'     },
};

const IMPACT_META = {
  bullish_usd:    { icon: '📈', label: 'Bullish USD',    color: 'var(--green)'  },
  bearish_usd:    { icon: '📉', label: 'Bearish USD',    color: 'var(--red)'    },
  bullish_crypto: { icon: '🚀', label: 'Bullish Crypto', color: 'var(--purple)' },
  bearish_crypto: { icon: '📉', label: 'Bearish Crypto', color: 'var(--red)'    },
  mixed:          { icon: '↔️', label: 'Mixed',           color: 'var(--yellow)' },
  neutral:        { icon: '➖', label: 'Neutral',         color: 'var(--text-3)' },
};

const FILTERS = ['all', 'trend', 'speech', 'event', 'news', 'crypto'];

// ── sub-components ────────────────────────────────────────────────────────────

function InstPill({ name }) {
  const s = INST_STYLES[name] ?? { color: 'var(--text-2)', bg: 'var(--surface-3)', border: 'var(--border)' };
  return (
    <span className="inst-pill" style={{ color: s.color, background: s.bg, borderColor: s.border }}>
      {name}
    </span>
  );
}

function PulseCard({ label, value, sub, color }) {
  return (
    <div className="pulse-card">
      <div className="pulse-card-label">{label}</div>
      <div className="pulse-card-value" style={{ color }}>{value}</div>
      {sub && <div className="pulse-card-sub">{sub}</div>}
    </div>
  );
}

function BriefingCard({ item, index }) {
  const [expanded, setExpanded] = useState(false);
  const cat    = CATEGORY_META[item.category] ?? CATEGORY_META.news;
  const lbl    = LABEL_META[item.label]       ?? LABEL_META.fact;
  const impact = IMPACT_META[item.marketImpact] ?? IMPACT_META.neutral;

  return (
    <article
      className={`briefing-card briefing-card-${item.importance}`}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* Meta row */}
      <div className="briefing-meta">
        <span className={`badge badge-${item.category}`}>{cat.icon} {cat.label}</span>
        <span className={`badge badge-${item.label}`}>{lbl.icon} {lbl.label}</span>
        {item.importance === 'high' && (
          <span className="badge badge-high">🔥 High Impact</span>
        )}
        <span className={`badge badge-${item.marketImpact}`}>{impact.icon} {impact.label}</span>
      </div>

      {/* Headline */}
      <p className="briefing-headline">{item.headline}</p>

      {/* Summary */}
      <p className="briefing-summary">{item.summary}</p>

      {/* Affected pairs */}
      {(item.affectedPairs ?? []).length > 0 && (
        <div className="briefing-pairs">
          <span style={{ fontSize: '0.72rem', color: 'var(--text-3)', marginRight: 4 }}>Affects:</span>
          {item.affectedPairs.map(p => <InstPill key={p} name={p} />)}
          {(item.instruments ?? []).filter(i => !(item.affectedPairs ?? []).includes(i)).map(i => <InstPill key={i} name={i} />)}
        </div>
      )}

      {/* Explanation toggle */}
      {item.explanation && (
        <>
          <button
            onClick={() => setExpanded(e => !e)}
            className="btn btn-ghost"
            style={{ padding: '0.3rem 0.8rem', fontSize: '0.8rem', marginBottom: expanded ? '0.6rem' : 0, marginTop: '0.2rem' }}
          >
            {expanded ? '▲ Hide explanation' : '▼ Why does this matter?'}
          </button>
          {expanded && (
            <div className="briefing-explanation">
              <div className="briefing-explanation-label">📖 Trader's Explanation</div>
              {item.explanation}
            </div>
          )}
        </>
      )}

      {/* Source */}
      <div className="briefing-source" style={{ marginTop: '0.5rem' }}>
        {item.sourceUrl
          ? <>Source: <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceTitle || item.sourceUrl}</a></>
          : 'No source available'
        }
      </div>
    </article>
  );
}

// ── market pulse strip ────────────────────────────────────────────────────────

function MarketPulse({ items }) {
  const trends     = items.filter(i => i.category === 'trend');
  const highImpact = items.filter(i => i.importance === 'high').length;
  const speeches   = items.filter(i => i.category === 'speech').length;
  const bullishUSD = items.filter(i => i.marketImpact === 'bullish_usd').length;
  const bearishUSD = items.filter(i => i.marketImpact === 'bearish_usd').length;
  const cryptoBull = items.filter(i => i.marketImpact === 'bullish_crypto').length;
  const sentiment  = bullishUSD > bearishUSD ? 'USD Bullish' : bearishUSD > bullishUSD ? 'USD Bearish' : 'Mixed';
  const sentColor  = bullishUSD > bearishUSD ? 'var(--green)' : bearishUSD > bullishUSD ? 'var(--red)' : 'var(--yellow)';

  return (
    <div className="pulse-strip">
      <PulseCard label="Market Sentiment" value={sentiment} sub={`${bullishUSD}↑ ${bearishUSD}↓`} color={sentColor} />
      <PulseCard label="High Impact Items" value={highImpact} sub="today" color={highImpact > 3 ? 'var(--red)' : 'var(--yellow)'} />
      <PulseCard label="CB Speeches" value={speeches} sub="central bank" color="var(--purple)" />
      <PulseCard label="Crypto Signal" value={cryptoBull > 0 ? 'Bullish' : 'Neutral'} sub={`${cryptoBull} bullish items`} color="var(--purple)" />
      <PulseCard label="Active Trends" value={trends.length} sub="directional" color="var(--cyan)" />
    </div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────

export default function BriefingPage() {
  const [briefing, setBriefing] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [filter,   setFilter]   = useState('all');

  useEffect(() => {
    fetchBriefing()
      .then(d => setBriefing(d))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const allItems = briefing?.items ?? [];
  const items    = filter === 'all' ? allItems : allItems.filter(i => i.category === filter);

  const counts = allItems.reduce((acc, i) => {
    acc[i.category] = (acc[i.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="container page">
      <div className="page-hero">
        <h1>Daily Briefing</h1>
        <p>
          Today's trends, speeches, events and breaking news from Forex Factory, ForexLive &amp; FXStreet —
          with full trader explanations for every item.
        </p>
      </div>

      <Disclaimer />

      {/* Market pulse */}
      {allItems.length > 0 && <MarketPulse items={allItems} />}

      {/* Stats strip */}
      {briefing && (
        <div className="stats-strip">
          <div className="stat-chip">📅 <strong>{briefing.date}</strong></div>
          <div className="stat-chip">📊 <strong>{allItems.length}</strong> items</div>
          {Object.entries(counts).sort((a,b) => b[1]-a[1]).map(([k, v]) => {
            const m = CATEGORY_META[k];
            return m ? (
              <div className="stat-chip" key={k}>
                {m.icon} <strong style={{ color: m.color }}>{k}</strong>: {v}
              </div>
            ) : null;
          })}
        </div>
      )}

      {/* Filter tabs */}
      {briefing && (
        <div className="filter-tabs">
          {FILTERS.map(f => {
            const m = CATEGORY_META[f];
            const count = f === 'all' ? allItems.length : (counts[f] ?? 0);
            return (
              <button
                key={f}
                className={`filter-tab${filter === f ? ' active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {m ? `${m.icon} ` : ''}{f.charAt(0).toUpperCase() + f.slice(1)} ({count})
              </button>
            );
          })}
        </div>
      )}

      {loading && <SkeletonCards count={5} />}
      <ErrorMessage message={error} />

      {!loading && !error && items.length === 0 && (
        <div className="empty">
          <div className="empty-icon">📭</div>
          <p>{filter !== 'all' ? `No ${filter} items today.` : 'No briefing data available.'}</p>
        </div>
      )}

      {/* High importance first, then rest */}
      {[...items.filter(i => i.importance === 'high'), ...items.filter(i => i.importance !== 'high')]
        .map((item, i) => <BriefingCard key={i} item={item} index={i} />)}
    </div>
  );
}
