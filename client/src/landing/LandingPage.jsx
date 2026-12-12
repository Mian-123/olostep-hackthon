import Hero3D          from './Hero3D.jsx';
import MarketTicker    from './MarketTicker.jsx';
import AboutBento      from './AboutBento.jsx';
import FeedbackSection from './FeedbackSection.jsx';
import ContactSection  from './ContactSection.jsx';
import Footer          from './Footer.jsx';

// Features section — referenced by nav
function FeaturesSection() {
  const FEATURES = [
    { icon: '📰', color: 'var(--amber)',   bg: 'var(--amber-dim)',              title: 'Daily Briefing',      desc: 'Trends, speeches and breaking news from Forex Factory, ForexLive and FXStreet — with a full trader explanation for every item. Labelled fact / expectation / opinion.' },
    { icon: '⚡', color: 'var(--red)',     bg: 'rgba(255,77,77,0.1)',           title: 'Event-Risk Alerts',   desc: 'Every upcoming high-impact event with a forex + crypto market behaviour forecast, impact score 1–10, danger window and a plain-English daily alert.' },
    { icon: '🔍', color: '#8B5CF6',        bg: 'rgba(139,92,246,0.1)',          title: 'Claim Checker',       desc: 'Paste any signal or tip. Each claim is split apart, verified with live Olostep web evidence and given a verdict with confidence score and full reasoning.' },
    { icon: '📊', color: 'var(--emerald)', bg: 'rgba(0,230,118,0.1)',           title: 'Trade Ready',         desc: 'Enter your trade setup. Get instant risk math, code-checked preparation flags with fixed explanations, event-proximity alerts and a readiness verdict.' },
  ];

  return (
    <section className="lp-section" id="features">
      <div className="lp-container">
        <div className="lp-section-eyebrow">⬡ Platform Features</div>
        <h2 className="lp-section-title">
          Four tools.<br />One mission: verified trading.
        </h2>
        <p className="lp-section-sub">
          Every feature is built around one rule — no claim or decision is shown without
          a citable source or a deterministic code calculation.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginTop: '3rem' }}>
          {FEATURES.map((f, i) => (
            <div
              key={i}
              className="bento-card fade-up"
              style={{ animationDelay: `${i * 0.08}s`, borderTop: `2px solid ${f.color}` }}
            >
              <div className="bento-icon" style={{ background: f.bg, fontSize: '1.5rem' }}>{f.icon}</div>
              <h3 className="bento-title" style={{ fontSize: '1.1rem' }}>{f.title}</h3>
              <p className="bento-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div style={{ background: 'var(--obs)' }}>
      <Hero3D />
      <MarketTicker />
      <AboutBento />
      <FeaturesSection />
      <FeedbackSection />
      <ContactSection />
      <Footer />
    </div>
  );
}
