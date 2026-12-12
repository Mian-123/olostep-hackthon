import { useEffect, useState } from 'react';
import { fetchEvents } from '../api.js';
import Disclaimer    from '../components/Disclaimer.jsx';
import ErrorMessage  from '../components/ErrorMessage.jsx';
import SkeletonCards from '../components/SkeletonCards.jsx';

// ── helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return { dateStr: '—', relative: '', urgent: false, soon: false };
  const d    = new Date(iso);
  const now  = new Date();
  const diff = d - now;
  const hrs  = diff / 3600000;

  const dateStr = d.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  let relative = '';
  if (diff > 0) {
    if      (hrs < 1)   relative = `in ${Math.round(diff / 60000)}m`;
    else if (hrs < 24)  relative = `in ${Math.round(hrs)}h`;
    else                relative = `in ${Math.round(hrs / 24)}d`;
  } else if (diff > -3600000) {
    relative = 'happening now';
  }

  return { dateStr, relative, urgent: hrs > 0 && hrs < 3, soon: hrs > 0 && hrs < 24, happening: diff > -3600000 && diff <= 0 };
}

function ImpactBar({ score }) {
  const pct   = Math.min(100, (score ?? 5) * 10);
  const color = pct >= 80 ? 'var(--red)' : pct >= 50 ? 'var(--yellow)' : 'var(--green)';
  return (
    <div className="impact-meter">
      <div className="impact-meter-label">
        <span>Market Impact Score</span>
        <span style={{ color, fontWeight: 700 }}>{score ?? '?'}/10</span>
      </div>
      <div className="impact-meter-track">
        <div className="impact-meter-fill" style={{ width: `${pct}%`, background: `linear-gradient(90deg, var(--accent), ${color})` }} />
      </div>
    </div>
  );
}

// ── daily alerts banner ───────────────────────────────────────────────────────

function DailyAlertsBanner({ events }) {
  const alertEvents = events.filter(e => e.dailyAlert && (
    new Date(e.eventDate) - new Date() < 24 * 3600000 &&
    new Date(e.eventDate) > new Date()
  ));
  if (alertEvents.length === 0) return null;
  return (
    <div className="card card-red" style={{ marginBottom: '1.5rem' }}>
      <div className="section-label">⚡ Today's Trading Alerts</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {alertEvents.map((ev, i) => (
          <div key={i} className="daily-alert">
            <span>⚡</span>
            <span>{ev.dailyAlert}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── event card ────────────────────────────────────────────────────────────────

function EventCard({ ev, index }) {
  const [open, setOpen] = useState(false);
  const dateInfo   = formatDate(ev.eventDate);
  const impactColor = (ev.impactScore ?? 5) >= 8 ? 'var(--red)' : (ev.impactScore ?? 5) >= 5 ? 'var(--yellow)' : 'var(--green)';

  return (
    <div
      className="event-card"
      style={{ animationDelay: `${index * 0.04}s`, borderLeft: dateInfo.urgent ? '3px solid var(--red)' : dateInfo.soon ? '3px solid var(--yellow)' : undefined }}
    >
      {/* Header — click to expand */}
      <div className="event-header" onClick={() => setOpen(o => !o)}>
        <div className="event-left">
          {/* Pulsing impact dot */}
          <span style={{
            width: 11, height: 11, borderRadius: '50%', flexShrink: 0,
            background: impactColor,
            boxShadow: dateInfo.urgent ? `0 0 0 3px rgba(255,77,109,0.3)` : `0 0 6px ${impactColor}66`,
          }} />
          <span className={`badge badge-${ev.impact ?? 'high'}`}>{ev.impact ?? 'high'}</span>
          <span className="event-name">{ev.name}</span>
          <span className="event-currency">{ev.currency}</span>
          {dateInfo.urgent   && <span style={{ fontSize: '0.68rem', background: 'var(--red-bg)', color: 'var(--red)', border: '1px solid var(--red-border)', padding: '1px 7px', borderRadius: 999, fontWeight: 800 }}>⚡ URGENT</span>}
          {dateInfo.happening && <span style={{ fontSize: '0.68rem', background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid var(--green-border)', padding: '1px 7px', borderRadius: 999, fontWeight: 800 }}>🔴 LIVE</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="event-date">
            <div>{dateInfo.dateStr}</div>
            {dateInfo.relative && (
              <div className="event-countdown" style={{ color: dateInfo.urgent ? 'var(--red)' : dateInfo.soon ? 'var(--yellow)' : 'var(--accent-3)' }}>
                {dateInfo.relative}
              </div>
            )}
          </div>
          <span className={`event-chevron${open ? ' open' : ''}`}>▼</span>
        </div>
      </div>

      {/* Expanded body */}
      {open && (
        <div className="event-body">
          {/* Description */}
          {ev.description && <p className="event-description">{ev.description}</p>}

          {/* Impact score bar */}
          <ImpactBar score={ev.impactScore} />

          {/* Daily alert */}
          {ev.dailyAlert && (
            <div className="daily-alert">
              <span>⚡</span>
              <span>{ev.dailyAlert}</span>
            </div>
          )}

          {/* Danger window */}
          {ev.dangerWindow && (
            <div className="danger-window-box">
              🚫 Danger window: {ev.dangerWindow}
            </div>
          )}

          {/* Forex + Crypto forecasts */}
          {(ev.forexForecast || ev.cryptoForecast) && (
            <div className="forecast-grid">
              {ev.forexForecast && (
                <div className="forecast-box">
                  <div className="forecast-box-title forecast-box-title-forex">📊 Forex Market Behaviour</div>
                  <p>{ev.forexForecast}</p>
                </div>
              )}
              {ev.cryptoForecast && (
                <div className="forecast-box">
                  <div className="forecast-box-title forecast-box-title-crypto">₿ Crypto Market Behaviour</div>
                  <p>{ev.cryptoForecast}</p>
                </div>
              )}
            </div>
          )}

          {/* Affected pairs */}
          {(ev.affectedPairs ?? []).length > 0 && (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-3)' }}>Pairs affected:</span>
              {ev.affectedPairs.map(p => (
                <span key={p} style={{ fontSize: '0.75rem', fontWeight: 700, padding: '1px 8px', borderRadius: 999, background: 'var(--surface-4)', border: '1px solid var(--border)', color: 'var(--accent-3)' }}>
                  {p}
                </span>
              ))}
            </div>
          )}

          {/* Prior outcomes */}
          {(ev.priorOutcomes ?? []).length > 0 && (
            <>
              <p className="prior-heading">What happened last time</p>
              {ev.priorOutcomes.map((p, i) => (
                <div className="prior-item" key={i}>
                  <span className="prior-date">{p.date}</span>
                  <div>
                    <span>{p.summary}</span>
                    {p.sourceUrl && (
                      <div style={{ marginTop: 2, fontSize: '0.76rem' }}>
                        <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>Source ↗</a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Source */}
          {ev.sourceUrl && (
            <div style={{ marginTop: '0.9rem', fontSize: '0.78rem', color: 'var(--text-3)' }}>
              <a href={ev.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                {ev.sourceTitle || ev.sourceUrl} ↗
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────

export default function EventRiskPage() {
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [view,    setView]    = useState('all'); // 'all' | 'forex' | 'crypto'

  useEffect(() => {
    fetchEvents()
      .then(d => setEvents(d))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = events.filter(ev => {
    if (view === 'all') return true;
    if (view === 'forex')  return !['BTC','ETH','XRP'].includes(ev.currency);
    if (view === 'crypto') return ['BTC','ETH','XRP'].includes(ev.currency) || (ev.cryptoForecast?.length > 0);
    return true;
  });

  const highCount   = events.filter(e => e.impact === 'high').length;
  const urgentCount = events.filter(e => { const h = (new Date(e.eventDate) - new Date()) / 3600000; return h > 0 && h < 24; }).length;
  const avgScore    = events.length ? (events.reduce((s, e) => s + (e.impactScore ?? 5), 0) / events.length).toFixed(1) : '—';

  return (
    <div className="container page">
      <div className="page-hero">
        <h1>Event-Risk Alerts</h1>
        <p>
          Every upcoming high-impact event with a full forex and crypto market behaviour forecast,
          impact score, danger window and daily alert. Click any card to expand.
        </p>
      </div>

      <Disclaimer />

      {/* Daily alerts banner */}
      {events.length > 0 && <DailyAlertsBanner events={events} />}

      {/* Stats */}
      {events.length > 0 && (
        <div className="stats-strip">
          <div className="stat-chip">📅 Next 7 days</div>
          <div className="stat-chip">🗓 <strong>{events.length}</strong> events</div>
          <div className="stat-chip" style={{ color: 'var(--red)' }}>⚡ <strong>{highCount}</strong> high impact</div>
          <div className="stat-chip" style={{ color: 'var(--yellow)' }}>⏰ <strong>{urgentCount}</strong> within 24h</div>
          <div className="stat-chip">📊 avg score <strong>{avgScore}</strong>/10</div>
        </div>
      )}

      {/* View toggle */}
      {events.length > 0 && (
        <div className="filter-tabs">
          {[
            { key: 'all',    label: `All Events (${events.length})`       },
            { key: 'forex',  label: `📊 Forex (${events.filter(e => !['BTC','ETH'].includes(e.currency)).length})` },
            { key: 'crypto', label: `₿ Crypto Impact (${events.filter(e => e.cryptoForecast?.length > 10).length})` },
          ].map(({ key, label }) => (
            <button key={key} className={`filter-tab${view === key ? ' active' : ''}`} onClick={() => setView(key)}>
              {label}
            </button>
          ))}
        </div>
      )}

      {loading && <SkeletonCards count={5} />}
      <ErrorMessage message={error} />

      {!loading && !error && filtered.length === 0 && (
        <div className="empty">
          <div className="empty-icon">📅</div>
          <p>No events found for the next 7 days.</p>
        </div>
      )}

      {/* High impact first */}
      {[...filtered.filter(e => e.impact === 'high'), ...filtered.filter(e => e.impact !== 'high')]
        .map((ev, i) => <EventCard key={ev._id ?? ev.name} ev={ev} index={i} />)}
    </div>
  );
}
