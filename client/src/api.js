/**
 * api.js
 * All fetch calls to the TradeTruth API.
 * Base URL is empty in development (Vite proxy forwards /api → localhost:4000).
 */

const BASE = '/api';

/** Throw a descriptive error when the server responds with ok:false. */
async function handleResponse(res) {
  const json = await res.json();
  if (!json.ok) {
    const msg = typeof json.error === 'object'
      ? JSON.stringify(json.error)
      : (json.error ?? 'Unknown error');
    throw new Error(msg);
  }
  return json.data;
}

// ── Briefing ──────────────────────────────────────────────────────────────────

/** GET /api/briefing — returns today's labelled news items. */
export async function fetchBriefing() {
  const res = await fetch(`${BASE}/briefing`);
  return handleResponse(res);
}

// ── Events ────────────────────────────────────────────────────────────────────

/** GET /api/events — returns upcoming high-impact events (next 7 days). */
export async function fetchEvents() {
  const res = await fetch(`${BASE}/events`);
  return handleResponse(res);
}

// ── Claims ────────────────────────────────────────────────────────────────────

/**
 * POST /api/claims — check a pasted trading signal.
 * @param {string} signal
 */
export async function checkSignal(signal) {
  const res = await fetch(`${BASE}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signal }),
  });
  return handleResponse(res);
}

/**
 * GET /api/claims/:id — retrieve a previous claim-check result.
 * @param {string} id
 */
export async function fetchClaimCheck(id) {
  const res = await fetch(`${BASE}/claims/${id}`);
  return handleResponse(res);
}

// ── Trade Ready ───────────────────────────────────────────────────────────────

/**
 * POST /api/trade-ready — evaluate beginner trade readiness.
 * @param {object} params
 * @param {string}  params.instrument
 * @param {number}  params.accountBalance
 * @param {number}  params.riskAmount
 * @param {number}  params.stopLossPips
 * @param {number}  [params.pipValue]
 * @param {number}  [params.leverage]
 * @param {boolean} params.hasSetStopLoss
 */
export async function evaluateReadiness(params) {
  const res = await fetch(`${BASE}/trade-ready`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleResponse(res);
}
