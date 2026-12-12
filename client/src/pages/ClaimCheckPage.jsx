import { useState, useEffect, useRef } from 'react';
import { checkSignal } from '../api.js';
import Disclaimer  from '../components/Disclaimer.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const VERDICT_META = {
  supported:    { icon: '✅', label: 'Supported',    color: 'var(--green)'  },
  contradicted: { icon: '❌', label: 'Contradicted', color: 'var(--red)'    },
  unverifiable: { icon: '❔', label: 'Unverifiable', color: 'var(--text-2)' },
  speculation:  { icon: '💭', label: 'Speculation',  color: 'var(--yellow)' },
  red_flag:     { icon: '🚩', label: 'Red Flag',     color: 'var(--red)'    },
};

const EXAMPLES = [
  'Gold will hit 2800 after the Fed cuts rates. 95% accuracy, guaranteed profit.',
  'CPI data came in hot today, raising concerns about further rate hikes.',
  'BTC always pumps after the halving. 100% guaranteed. Join our VIP group now!',
];

const ANALYZE_STEPS = [
  'Splitting signal into claims…',
  'Searching web for evidence…',
  'Verifying each claim…',
  'Generating verdicts…',
];

function ClaimCard({ claim }) {
  const meta = VERDICT_META[claim.verdict] ?? { icon: '•', label: claim.verdict, color: 'var(--text-2)' };
  return (
    <div className={`claim-card claim-card-${claim.verdict}`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
        <span style={{ fontSize: '1rem' }}>{meta.icon}</span>
        <span className={`badge badge-${claim.verdict}`}>{meta.label}</span>
      </div>
      <p className="claim-text">{claim.text}</p>
      {claim.explanation && <p className="claim-explanation">{claim.explanation}</p>}
      {claim.sourceUrl
        ? <p className="claim-source">Source: <a href={claim.sourceUrl} target="_blank" rel="noopener noreferrer">{claim.sourceTitle || claim.sourceUrl}</a></p>
        : claim.reason
        ? <p className="claim-reason">{claim.reason}</p>
        : <p className="claim-source">No web source available</p>
      }
    </div>
  );
}

function AnalyzingState({ step }) {
  return (
    <div className="analyzing-overlay">
      <div className="spinner" style={{ marginBottom: '1.25rem' }} />
      <p className="analyzing-title">Analysing signal…</p>
      <p className="analyzing-sub">This can take 20–40 seconds while we search live evidence.</p>
      <div className="analyzing-steps">
        {ANALYZE_STEPS.map((s, i) => (
          <div key={i} className={`analyzing-step${i < step ? ' done' : i === step ? ' active' : ''}`}>
            <span>{i < step ? '✓' : i === step ? '→' : '○'}</span>
            <span>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ClaimCheckPage() {
  const [signal,  setSignal]  = useState('');
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [step,    setStep]    = useState(0);
  const [error,   setError]   = useState('');
  const stepRef = useRef(null);

  // Animate the step counter while loading
  useEffect(() => {
    if (!loading) { setStep(0); return; }
    setStep(0);
    let s = 0;
    stepRef.current = setInterval(() => {
      s = Math.min(s + 1, ANALYZE_STEPS.length - 1);
      setStep(s);
    }, 5500);
    return () => clearInterval(stepRef.current);
  }, [loading]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!signal.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await checkSignal(signal);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function loadExample(text) { setSignal(text); setResult(null); setError(''); }

  const redFlags = result?.claims?.filter(c => c.verdict === 'red_flag') ?? [];
  const withSources = result?.claims?.filter(c => c.sourceUrl)?.length ?? 0;

  return (
    <div className="container page">
      <div className="page-hero">
        <h1>Claim Checker <span className="nav-badge" style={{ fontSize: '0.65rem', verticalAlign: 'middle', marginLeft: 4 }}>HERO</span></h1>
        <p>Paste a trading signal or tip. Each claim is split apart and verified with live web evidence.</p>
      </div>

      <Disclaimer />

      {/* Input */}
      <div className="signal-box">
        <textarea
          placeholder={'Paste a trading signal, tip, or message here…\ne.g. "Gold will hit 2800 after the Fed cuts rates. 95% accuracy, guaranteed profit."'}
          value={signal}
          onChange={e => setSignal(e.target.value)}
          rows={5}
          disabled={loading}
        />
        <div className="signal-box-footer">
          <div className="signal-hint">
            Try an example:&nbsp;
            {EXAMPLES.map((ex, i) => (
              <button key={i} className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: '0.75rem', marginRight: 4 }} onClick={() => loadExample(ex)} type="button">
                #{i + 1}
              </button>
            ))}
          </div>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={loading || !signal.trim()}
          >
            {loading ? <><span className="spinner spinner-sm" /> Checking…</> : '🔍 Check Claims'}
          </button>
        </div>
      </div>

      <ErrorMessage message={error} />

      {/* Loading state */}
      {loading && <AnalyzingState step={step} />}

      {/* Results */}
      {result && !loading && (
        <div>
          {/* Red flag banner */}
          {redFlags.length > 0 && (
            <div className="red-flag-banner">
              <span className="red-flag-banner-icon">🚩</span>
              <div>
                <p className="red-flag-banner-title">
                  {redFlags.length} red flag{redFlags.length > 1 ? 's' : ''} found in this signal
                </p>
                <p className="red-flag-banner-desc">
                  This signal contains claims with manipulative language, guaranteed-profit promises, or impossible accuracy claims. These are common patterns in trading scams. Exercise extreme caution.
                </p>
              </div>
            </div>
          )}

          {/* Warning from AI fallback */}
          {result.warning && (
            <div style={{ background: 'var(--yellow-bg)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: 'var(--radius)', padding: '0.65rem 1rem', fontSize: '0.82rem', color: 'var(--yellow)', marginBottom: '1rem' }}>
              ⚠ {result.warning}
            </div>
          )}

          {/* Stats */}
          <div className="stats-strip" style={{ marginBottom: '1rem' }}>
            <div className="stat-chip">🔍 <strong>{result.claims?.length ?? 0}</strong> claims</div>
            {redFlags.length > 0 && <div className="stat-chip" style={{ color: 'var(--red)' }}>🚩 <strong>{redFlags.length}</strong> red flags</div>}
            <div className="stat-chip">🌐 <strong>{withSources}</strong> with web source</div>
          </div>

          {/* Claims */}
          {(result.claims ?? []).map((claim, i) => <ClaimCard key={i} claim={claim} />)}
        </div>
      )}
    </div>
  );
}
