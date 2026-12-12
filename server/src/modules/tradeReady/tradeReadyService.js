/**
 * tradeReadyService.js
 * Beginner trade-readiness check.
 *
 * NON-NEGOTIABLE rules:
 *  - NEVER output buy/sell/entry/target recommendations or profit promises.
 *  - Verdict (Ready / Caution / Wait) comes from CODE RULES ONLY — never from the LLM.
 *  - LLM adds an optional plain-language summary on top; if it fails the summary
 *    is omitted and the verdict/flags are still returned.
 *
 * Code-checked flags (each has a fixed explanation written in this file):
 *   WAIT  flags: no stop-loss, risk > 5%, high-impact event within 3 h
 *   CAUTION flags: risk 2–5%, leverage > 1:100, position too large, event within 24 h
 *
 * Verdict: worst flag level wins.
 *   any WAIT flag   → "wait"
 *   any CAUTION flag → "caution"
 *   none             → "ready"
 */

import { z } from 'zod';
import { generateText, LLMError } from '../../services/llm.js';
import { getUpcomingEvents } from '../events/eventsService.js';

// ── Input schema ──────────────────────────────────────────────────────────────

export const TradeInputSchema = z.object({
  instrument:     z.string().min(1),
  accountBalance: z.coerce.number().positive(),
  riskAmount:     z.coerce.number().positive(),
  stopLossPips:   z.coerce.number().positive(),
  pipValue:       z.coerce.number().positive().optional(), // USD per pip per lot (default 10)
  leverage:       z.coerce.number().positive().optional(), // e.g. 500 for 1:500
  hasSetStopLoss: z.coerce.boolean().default(false),
});

// ── Math helpers ──────────────────────────────────────────────────────────────

function calcRiskPct(riskAmount, accountBalance) {
  return (riskAmount / accountBalance) * 100;
}

function calcPositionSize(riskAmount, stopLossPips, pipValue = 10) {
  return riskAmount / (stopLossPips * pipValue);
}

// ── Flag engine ───────────────────────────────────────────────────────────────

/**
 * Each flag has:
 *   level       "wait" | "caution"
 *   id          unique string key
 *   label       short display name
 *   explanation fixed text written in code (works with no LLM)
 *   passed      true = no problem, false = problem found
 */

/** Check how many hours until the nearest upcoming high-impact event. */
async function hoursToNearestEvent(instrument) {
  try {
    const events = await getUpcomingEvents();
    const now    = Date.now();
    const relevant = events.filter(e =>
      e.impact === 'high' &&
      (!instrument || !e.currency || instrument.includes(e.currency))
    );
    if (relevant.length === 0) return Infinity;
    const nearest = relevant.reduce((min, e) => {
      const diff = new Date(e.eventDate).getTime() - now;
      return diff > 0 && diff < min ? diff : min;
    }, Infinity);
    return nearest === Infinity ? Infinity : nearest / 1000 / 3600;
  } catch {
    return Infinity; // fail open — don't block trade prep if events fetch fails
  }
}

async function buildFlags(input, riskPct, positionSizeLots) {
  const pipValue = input.pipValue ?? 10;
  const leverage = input.leverage ?? null;

  // Max sensible position for account size: 1 lot per $1000 at 1:100 leverage
  const maxLots        = input.accountBalance / 1000;
  const positionTooBig = positionSizeLots > maxLots * 2;

  const hoursToEvent = await hoursToNearestEvent(input.instrument);

  const flags = [
    {
      id:          'no_stop_loss',
      level:       'wait',
      label:       'No stop-loss',
      explanation: 'No stop-loss: a single bad move can wipe out a large part of your account with no automatic exit.',
      passed:      input.hasSetStopLoss,
    },
    {
      id:          'risk_above_5pct',
      level:       'wait',
      label:       'Risk above 5%',
      explanation: 'Risk above 5% of account: statistically, a short losing streak will cause severe drawdown at this size.',
      passed:      riskPct <= 5,
    },
    {
      id:          'risk_above_2pct',
      level:       'caution',
      label:       'Risk above 2%',
      explanation: 'Risk above 2% of account: professional traders typically limit single-trade risk to 1% or less.',
      passed:      riskPct <= 2,
    },
    {
      id:          'high_leverage',
      level:       'caution',
      label:       'Leverage above 1:100',
      explanation: 'Leverage above 1:100 amplifies losses proportionally. At 1:500, a 0.2% move against you erases the full margin.',
      passed:      leverage == null || leverage <= 100,
    },
    {
      id:          'position_too_large',
      level:       'caution',
      label:       'Position size too large for account',
      explanation: `Position size of ${positionSizeLots.toFixed(4)} lots is large relative to your $${input.accountBalance} account. Consider reducing risk amount or widening stop-loss.`,
      passed:      !positionTooBig,
    },
    {
      id:          'event_within_3h',
      level:       'wait',
      label:       'High-impact event within 3 hours',
      explanation: 'A high-impact economic event is due within 3 hours. Spreads widen and volatility spikes around releases; most experienced traders step aside.',
      passed:      hoursToEvent > 3,
    },
    {
      id:          'event_within_24h',
      level:       'caution',
      label:       'High-impact event within 24 hours',
      explanation: 'A high-impact event is scheduled within 24 hours. Markets may already be positioning ahead of the release.',
      passed:      hoursToEvent > 24,
    },
  ];

  // Determine overall verdict from code flags only
  const verdict = flags.some(f => !f.passed && f.level === 'wait')
    ? 'wait'
    : flags.some(f => !f.passed && f.level === 'caution')
    ? 'caution'
    : 'ready';

  return { flags, verdict };
}

// ── LLM summary (optional) ────────────────────────────────────────────────────

async function buildSummary(input, riskPct, positionSizeLots, verdict, flags) {
  const failingLabels = flags.filter(f => !f.passed).map(f => f.label);

  const prompt =
    'You are an educational assistant for beginner forex/crypto traders.\n' +
    'Do NOT mention buy, sell, entry price, take-profit, or profit targets.\n' +
    'Write 2-3 plain-English sentences explaining WHY the readiness verdict is ' +
    verdict.toUpperCase() + ' for this trade setup.\n' +
    'Focus on these specific preparation issues: ' +
    (failingLabels.length ? failingLabels.join(', ') : 'none — all checks passed') + '.\n\n' +
    'Trade context:\n' +
    `- Instrument: ${input.instrument}\n` +
    `- Account: $${input.accountBalance}, risk: $${input.riskAmount} (${riskPct.toFixed(2)}%)\n` +
    `- Position size: ${positionSizeLots.toFixed(4)} lots\n` +
    `- Stop-loss set: ${input.hasSetStopLoss ? 'Yes' : 'No'}\n` +
    `- Leverage: ${input.leverage ? '1:' + input.leverage : 'not specified'}\n\n` +
    'Reply with plain text only — no lists, no headings.';

  try {
    return await generateText(prompt);
  } catch (err) {
    if (err instanceof LLMError) return null; // summary is optional
    throw err;
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

/**
 * Evaluate trade readiness for a beginner.
 * Verdict and flags come from code rules only.
 * LLM adds an optional plain-language summary.
 *
 * @param {object} rawInput
 * @returns {Promise<object>}
 */
export async function evaluateTradeReadiness(rawInput) {
  const input            = TradeInputSchema.parse(rawInput);
  const pipValue         = input.pipValue ?? 10;
  const riskPct          = calcRiskPct(input.riskAmount, input.accountBalance);
  const positionSizeLots = calcPositionSize(input.riskAmount, input.stopLossPips, pipValue);

  const { flags, verdict } = await buildFlags(input, riskPct, positionSizeLots);
  const summary            = await buildSummary(input, riskPct, positionSizeLots, verdict, flags);

  return {
    instrument:        input.instrument,
    accountBalance:    input.accountBalance,
    riskAmount:        input.riskAmount,
    riskPct:           parseFloat(riskPct.toFixed(2)),
    positionSizeLots:  parseFloat(positionSizeLots.toFixed(4)),
    stopLossPips:      input.stopLossPips,
    pipValue,
    leverage:          input.leverage ?? null,
    verdict,                   // from code only
    flags,                     // full flag list with passed/failed + fixed explanations
    summary:           summary ?? 'AI summary unavailable — see flags above.',
    disclaimer:        'Educational tool only — not financial advice. Never risk more than you can afford to lose.',
  };
}
