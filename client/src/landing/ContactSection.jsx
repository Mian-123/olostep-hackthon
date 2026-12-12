import { useState } from 'react';

const INQUIRY_TYPES = [
  'General Inquiry',
  'API Access',
  'Institutional Onboarding',
  'Technical Support',
  'Press & Media',
  'Bug Report',
];

const CHANNELS = [
  {
    icon: '📧',
    iconBg: 'var(--amber-dim)',
    title: '24/7 Institutional Desk',
    val: 'desk@tradetruth.io',
    badge: { label: 'Online', cls: 'badge-online' },
    href: 'mailto:desk@tradetruth.io',
  },
  {
    icon: '📖',
    iconBg: 'rgba(59,130,246,0.1)',
    title: 'API Documentation',
    val: 'docs.tradetruth.io',
    badge: { label: 'v2.4.1', cls: 'badge-docs' },
    href: '#',
  },
  {
    icon: '💬',
    iconBg: 'rgba(139,92,246,0.1)',
    title: 'Discord Community',
    val: 'discord.gg/tradetruth',
    badge: { label: '2,840 online', cls: 'badge-online' },
    href: '#',
  },
  {
    icon: '✈️',
    iconBg: 'rgba(0,170,228,0.1)',
    title: 'Telegram Channel',
    val: 't.me/tradetruth_official',
    badge: { label: '14.2k members', cls: 'badge-docs' },
    href: '#',
  },
];

export default function ContactSection() {
  const [form, setForm] = useState({ name: '', email: '', type: '', message: '' });
  const [state, setState] = useState('idle'); // idle | loading | success | error

  function set(k, v) { setForm(p => ({ ...p, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setState('loading');
    // Simulate API delay
    await new Promise(r => setTimeout(r, 1400));
    setState('success');
  }

  return (
    <section className="lp-section" id="contact" style={{ borderBottom: '1px solid var(--border)' }}>
      <div className="lp-container">
        <div className="lp-section-eyebrow">✉ Get in Touch</div>
        <h2 className="lp-section-title">
          Talk to a real person,<br />not a chatbot.
        </h2>
        <p className="lp-section-sub" style={{ marginBottom: '3rem' }}>
          Institutional inquiries, API integrations, or just a question about how the
          Claim Checker works — we respond within 2 hours during market hours.
        </p>

        <div className="contact-grid">
          {/* Left — support channels */}
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: '1.1rem' }}>
              Direct Channels
            </div>
            {CHANNELS.map((ch, i) => (
              <a
                key={i}
                href={ch.href}
                className="support-channel"
                style={{ display: 'flex', textDecoration: 'none' }}
              >
                <div className="support-ch-icon" style={{ background: ch.iconBg }}>
                  {ch.icon}
                </div>
                <div>
                  <div className="support-ch-title">{ch.title}</div>
                  <div className="support-ch-val">{ch.val}</div>
                  <div>
                    <span className={`support-ch-badge ${ch.badge.cls}`}>
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
                      {ch.badge.label}
                    </span>
                  </div>
                </div>
              </a>
            ))}
          </div>

          {/* Right — contact form */}
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: '1.1rem' }}>
              Send a Message
            </div>

            {state === 'success' ? (
              <div className="form-success fade-up">
                <span style={{ fontSize: '1.4rem' }}>✓</span>
                <div>
                  <div style={{ fontWeight: 800, marginBottom: '0.2rem' }}>Message received</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-2)', fontWeight: 400 }}>
                    We'll get back to you at {form.email} within 2 hours.
                  </div>
                </div>
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      className="form-input"
                      type="text"
                      placeholder="Alex Kowalski"
                      value={form.name}
                      onChange={e => set('name', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      className="form-input"
                      type="email"
                      placeholder="alex@fund.io"
                      value={form.email}
                      onChange={e => set('email', e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Inquiry Type</label>
                  <div style={{ position: 'relative' }}>
                    <select
                      className="form-select"
                      value={form.type}
                      onChange={e => set('type', e.target.value)}
                      required
                    >
                      <option value="" disabled>Select inquiry type…</option>
                      {INQUIRY_TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                    <span style={{ position: 'absolute', right: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none', fontSize: '0.75rem' }}>▼</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Message</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Describe your inquiry…"
                    value={form.message}
                    onChange={e => set('message', e.target.value)}
                    required
                    rows={5}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary-form"
                  disabled={state === 'loading'}
                >
                  {state === 'loading'
                    ? <><span className="spinner-sm" style={{ border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#090A0F', borderRadius: '50%', width: 16, height: 16, animation: 'spin 0.7s linear infinite', display: 'inline-block' }} /> Sending…</>
                    : 'Send Message →'
                  }
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
