export default function Disclaimer({ text }) {
  return (
    <div className="disclaimer">
      <span className="disclaimer-icon">⚠️</span>
      <span>{text ?? 'Educational tool — not financial advice. Never risk more than you can afford to lose.'}</span>
    </div>
  );
}
