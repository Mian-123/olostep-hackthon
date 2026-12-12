# TradeTruth
A trust layer for forex and crypto traders, built for the Olostep hackathon. It gathers live web evidence using the Olostep API and returns evidence-backed outputs with a source link on every claim.

Modules:
1. Daily Briefing: news labelled fact / expectation / opinion, mapped to instruments (XAUUSD, EURUSD, BTCUSD).
2. Event-Risk Alerts: upcoming high-impact events, danger windows, what happened last time.
3. Claim Checker (hero feature): split a pasted trading signal into parts; verify each with web evidence; verdicts: supported / contradicted / unverifiable / speculation / red_flag.
4. Trade Ready (beginners): user enters a trade they are THINKING about; deterministic position-size and risk math; returns Ready / Caution / Wait about preparation only.

Non-negotiable rules:
- NEVER output buy/sell/entry/target recommendations or profit promises.
- Every claim shown must have a source URL. No source means "unverifiable".
- Show "Educational tool, not financial advice" on every result screen.
- Say "red flags found", never accuse a person of being a scammer.