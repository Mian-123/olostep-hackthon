import { useState } from 'react';
import { evaluateReadiness } from '../api.js';
import Disclaimer   from '../components/Disclaimer.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const INSTRUMENTS = ['XAUUSD', 'EURUSD', 'BTCUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'Other'];

const VERDICT_META = {
  ready:   { icon: '✅', label: 'Ready',   desc: 'Your preparation checks out. Proceed with care.', cls: 'ready'   },
  caution: { icon: '⚠️', label: 'Caution', desc: 'Some preparation issues found. Review flags below.', cls: 'caution' },
  wait:    { icon: '🛑', label: 'Wait',    desc: 'Key criteria not met. Address the flags before proceeding.', cls: 'wait' },
};

function Input({ label, hint, ...props }) {
  return (
    <div className="form-group">
      <label className="form-label">
        {label}
        {hint && <span className="form-label-hint">{hint}</span>}
      </label>
      <input className="form-control" {...props} />
    </div>
  );
}

function MathTable({ result }) {
  const rows = [
    ['Instrument',      result.instrument],
    ['Account balance', `$${result.accountBalance.toLocaleString()}`],
    ['Risk amount',     `$${result.riskAmount}`],
    ['Risk %',          <span style={{ color: result.riskPct > 2 ? 'var(--red)' : result.riskPct > 1 ? 'var(--yellow)' : 'var(--green)', fontWeight: 700 }}>{result.riskPct}%</span>],
    ['Stop-loss',       `${result.stopLossPips} pips`],
    ['Pip value',       `$${result.pipValue} / lot`],
    ['Position size',   `${result.positionSizeLots} lots`],
    ...(result.leverage ? [['Leverage', `1:${result.leverage}`]] : []),
  ];
  return (
    <table className="math-table">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td>{k}</td>
            <td>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function FlagItem({ flag }) {
  const passing = flag.passed;
  const cls = passing ? 'flag-item flag-item-pass'
    : flag.level === 'wait' ? 'flag-item flag-item-fail-wait'
    : 'flag-item flag-item-fail-caution';
  const icon = passing ? '✅' : flag.level === 'wait' ? '🛑' : '⚠️';
  return (
    <div className={cls}>
      <span className="flag-icon">{icon}</span>
      <div style={{ flex: 1 }}>
        <div className="flag-label" style={{ color: passing ? 'var(--text-2)' : flag.level === 'wait' ? 'var(--red)' : 'var(--yellow)' }}>
          {flag.label}
          {!passing && (
            <span style={{ marginLeft: 8, fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: 999, background: flag.level === 'wait' ? 'var(--red-bg)' : 'var(--yellow-bg)', color: flag.level === 'wait' ? 'var(--red)' : 'var(--yellow)' }}>
              {flag.level.toUpperCase()}
            </span>
          )}
        </div>
        <p className="flag-explanation">{flag.explanation}</p>
      </div>
    </div>
  );
}

export default function TradeReadyPage() {
  const [form, setForm] = useState({
    instrument: 'XAUUSD', accountBalance: '', riskAmount: '',
    stopLossPips: '', pipValue: '', leverage: '', hasSetStopLoss: false,
  });
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true); setError(''); setResult(null);
    try {
      const data = await evaluateReadiness({
        instrument:     form.instrument,
        accountBalance: Number(form.accountBalance),
        riskAmount:     Number(form.riskAmount),
        stopLossPips:   Number(form.stopLossPips),
        hasSetStopLoss: form.hasSetStopLoss,
        ...(form.pipValue && { pipValue: Number(form.pipValue) }),
        ...(form.leverage && { leverage: Number(form.leverage) }),
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const vm = result ? (VERDICT_META[result.verdict] ?? VERDICT_META.caution) : null;
  const failCount = result?.flags?.filter(f => !f.passed).length ?? 0;

  return (
    <div className="container page">
      <div className="page-hero">
        <h1>Trade Ready?</h1>
        <p>Enter your trade details. We calculate your risk math and run preparation checks — no buy/sell advice, ever.</p>
      </div>

      <Disclaimer />

      {/* Form */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Instrument</label>
            <select className="form-control" value={form.instrument} onChange={e => set('instrument', e.target.value)}>
              {INSTRUMENTS.map(i => <option key={i}>{i}</option>)}
            </select>
          </div>

          <div className="form-grid">
            <Input label="Account balance" hint="(USD)" type="number" min="1" placeholder="e.g. 1000"
              value={form.accountBalance} onChange={e => set('accountBalance', e.target.value)} required />
            <Input label="Amount to risk" hint="(USD)" type="number" min="0.01" step="0.01" placeholder="e.g. 10"
              value={form.riskAmount} onChange={e => set('riskAmount', e.target.value)} required />
            <Input label="Stop-loss distance" hint="(pips)" type="number" min="0.1" step="0.1" placeholder="e.g. 20"
              value={form.stopLossPips} onChange={e => set('stopLossPips', e.target.value)} required />
            <Input label="Leverage" hint="optional, e.g. 100 for 1:100" type="number" min="1" placeholder="e.g. 100"
              value={form.leverage} onChange={e => set('leverage', e.target.value)} />
            <Input label="Pip value per lot" hint="optional, USD (default 10)" type="number" min="0.01" step="0.01" placeholder="10"
              value={form.pipValue} onChange={e => set('pipValue', e.target.value)} />
          </div>

          <label className="checkbox-row" style={{ marginBottom: '1.25rem' }}>
            <input type="checkbox" checked={form.hasSetStopLoss} onChange={e => set('hasSetStopLoss', e.target.checked)} />
            I have set a stop-loss on this trade
          </label>

          <button className="btn btn-primary btn-lg" type="submit"
            disabled={loading || !form.accountBalance || !form.riskAmount || !form.stopLossPips}>
            {loading
              ? <><span className="spinner spinner-sm" /> Evaluating…</>
              : '📊 Check Readiness'}
          </button>
        </form>
      </div>

      <ErrorMessage message={error} />

      {result && vm && (
        <div>
          {/* Verdict hero */}
          <div className={`verdict-hero verdict-hero-${result.verdict}`} style={{ marginBottom: '1.25rem' }}>
            <div className="verdict-hero-icon">{vm.icon}</div>
            <div className="verdict-hero-title" style={{ color: result.verdict === 'ready' ? 'var(--green)' : result.verdict === 'caution' ? 'var(--yellow)' : 'var(--red)' }}>
              {vm.label}
            </div>
            <p className="verdict-hero-desc">{vm.desc}</p>
            {result.summary && result.summary !== 'AI summary unavailable — see flags above.' && (
              <p style={{ marginTop: '0.9rem', fontSize: '0.9rem', color: 'var(--text-2)', borderTop: '1px solid var(--border)', paddingTop: '0.9rem' }}>
                {result.summary}
              </p>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
            {/* Risk Math */}
            <div className="card">
              <p className="section-label">Risk Math</p>
              <MathTable result={result} />
            </div>

            {/* Summary stats */}
            <div className="card">
              <p className="section-label">At a Glance</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-3)', marginBottom: 2 }}>Risk per trade</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: result.riskPct > 2 ? 'var(--red)' : result.riskPct > 1 ? 'var(--yellow)' : 'var(--green)' }}>
                    {result.riskPct}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-3)', marginBottom: 2 }}>Position size</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{result.positionSizeLots} <span style={{ fontSize: '0.85rem', color: 'var(--text-2)', fontWeight: 400 }}>lots</span></div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-3)', marginBottom: 2 }}>Flags triggered</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: failCount > 0 ? 'var(--red)' : 'var(--green)' }}>
                    {failCount} <span style={{ fontSize: '0.85rem', color: 'var(--text-2)', fontWeight: 400 }}>of {result.flags?.length}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Flags */}
          <div className="card">
            <p className="section-label" style={{ marginBottom: '1rem' }}>Preparation Flags</p>
            <div className="flag-list">
              {/* Show failing flags first */}
              {(result.flags ?? []).filter(f => !f.passed).map(f => <FlagItem key={f.id} flag={f} />)}
              {(result.flags ?? []).filter(f =>  f.passed).map(f => <FlagItem key={f.id} flag={f} />)}
            </div>
          </div>

          <Disclaimer text={result.disclaimer} />
        </div>
      )}
    </div>
  );
}
