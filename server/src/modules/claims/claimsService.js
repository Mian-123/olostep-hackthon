/**
 * claimsService.js
 * Hero feature: split a pasted trading signal into individual claims,
 * verify each factual/causal claim with live web evidence via Olostep,
 * then ask Gemini to deliver a verdict for each one.
 *
 * Verdicts: supported | contradicted | unverifiable | speculation | red_flag
 *
 * Source rules:
 *   - Rule-based verdicts (speculation, red_flag) NEVER get a web source URL.
 *     They carry a fixed `reason` string instead.
 *   - Factual/causal verdicts carry only sources cited by the evidence step.
 *
 * Graceful degradation:
 *   - If the LLM fails at any step the real error is logged to `warning`.
 *   - Rule-based fallback covers all claims without any AI.
 */

import { answer } from '../../services/olostepClient.js';
import { generateJSONWithMeta, SchemaType, LLMError } from '../../services/llm.js';
import ClaimCheckModel from '../../models/ClaimCheck.js';

const VERDICTS = ['supported', 'contradicted', 'unverifiable', 'speculation', 'red_flag'];

// ── Schemas ───────────────────────────────────────────────────────────────────

/**
 * Gemini schema: split raw signal text into discrete claims.
 * Critically: separate factual premises from price predictions so each
 * can be verified independently.
 */
const SPLIT_SCHEMA = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      text: { type: SchemaType.STRING },
      kind: { type: SchemaType.STRING, enum: ['factual', 'price_prediction', 'seller_promise', 'other'] },
    },
    required: ['text', 'kind'],
  },
};

/** Olostep answer schema: web-evidence lookup for a single claim */
const EVIDENCE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    evidenceSummary: { type: SchemaType.STRING },
    sourceUrl:       { type: SchemaType.STRING },
    sourceTitle:     { type: SchemaType.STRING },
  },
  required: ['evidenceSummary'],
};

/** Gemini schema: final verdict array — now includes confidence and detailedReasoning */
const VERDICT_SCHEMA = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      text:              { type: SchemaType.STRING },
      verdict:           { type: SchemaType.STRING, enum: VERDICTS },
      explanation:       { type: SchemaType.STRING },
      detailedReasoning: { type: SchemaType.STRING },
      confidence:        { type: SchemaType.NUMBER },
      whatItMeans:       { type: SchemaType.STRING },
    },
    required: ['text', 'verdict', 'explanation', 'confidence'],
  },
};

// ── Rule-based helpers ────────────────────────────────────────────────────────

/** Patterns that indicate price-prediction speculation without evidence. */
const PRICE_PREDICTION_RE =
  /\b(will\s+(hit|reach|go\s+to|drop\s+to|rise\s+to|fall\s+to)|targets?\s*\d|tp\s*\d)/i;

/** Patterns for guaranteed-profit / high-accuracy red flags. */
const RED_FLAG_RE =
  /\b(guaranteed|sure\s+(thing|win)|never\s+lose|no\s+risk|risk.?free|\d{2,3}\s*%\s*(accuracy|win|profit|success))/i;

/** Classify a claim text by kind using rules alone (no LLM needed). */
function ruleKind(text) {
  if (RED_FLAG_RE.test(text))         return 'seller_promise';
  if (PRICE_PREDICTION_RE.test(text)) return 'price_prediction';
  return 'factual';
}

/** Fixed reason strings shown instead of a web source for non-factual claims. */
const RULE_REASON = {
  price_prediction: 'Future prices cannot be verified — this is a prediction, not a fact.',
  seller_promise:   'Guaranteed profit claims are a common scam signal — no investment is risk-free.',
};

/** Build rule-based verdict for a single claim (no LLM). */
function ruleVerdict(text, kind) {
  if (kind === 'seller_promise') {
    return {
      text,
      verdict:     'red_flag',
      explanation: 'Contains language associated with guaranteed profits or unrealistic accuracy. '
                 + RULE_REASON.seller_promise,
      sourceUrl:   null,
      sourceTitle: '',
      reason:      RULE_REASON.seller_promise,
    };
  }
  if (kind === 'price_prediction') {
    return {
      text,
      verdict:     'speculation',
      explanation: 'Price prediction with no verifiable factual basis. '
                 + RULE_REASON.price_prediction,
      sourceUrl:   null,
      sourceTitle: '',
      reason:      RULE_REASON.price_prediction,
    };
  }
  return {
    text,
    verdict:     'unverifiable',
    explanation: 'Could not be verified — AI explanation unavailable right now.',
    sourceUrl:   null,
    sourceTitle: '',
    reason:      null,
  };
}

// ── LLM steps ─────────────────────────────────────────────────────────────────

/**
 * Split a raw signal into typed claims using Gemini.
 * Retries once on JSON parse failure.
 */
async function splitIntoClaims(rawSignal) {
  const prompt =
    'You are a trading-signal fact-checker. ' +
    'Split the signal below into individual claims. ' +
    'For each claim identify its kind:\n' +
    '  "factual"          – a verifiable statement about past or current market conditions or central-bank policy\n' +
    '  "price_prediction" – a forecast that a specific price will be reached\n' +
    '  "seller_promise"   – a guarantee of profit, accuracy percentage, or risk-free claim\n' +
    '  "other"            – greetings, timestamps, disclaimers (omit these)\n\n' +
    'IMPORTANT: separate compound sentences. ' +
    'Example: "Gold will hit 2800 after the Fed cuts rates" must become TWO claims:\n' +
    '  1. {"text":"The Fed will cut rates","kind":"factual"}\n' +
    '  2. {"text":"Gold will hit 2800","kind":"price_prediction"}\n\n' +
    'Limit to 10 claims. Omit "other" kind entirely.\n\n' +
    'Signal:\n"""\n' + rawSignal + '\n"""\n\n' +
    'Respond with a JSON array only. No prose, no markdown fences.';

  let attempt = 0;
  while (attempt < 2) {
    attempt++;
    try {
      const { result } = await generateJSONWithMeta(prompt, SPLIT_SCHEMA);
      const items = Array.isArray(result) ? result : [];
      return items
        .filter(i => i.text && i.kind !== 'other')
        .map(i => ({ text: String(i.text).trim(), kind: i.kind ?? 'factual' }));
    } catch (err) {
      if (err instanceof LLMError && err.code === 'LLM_UNAVAILABLE') throw err;
      if (attempt >= 2) throw err; // propagate after retry
      // JSON parse failure — retry with more explicit instruction
    }
  }
}

/**
 * Fetch live web evidence for one factual/causal claim via Olostep /answers.
 * Returns null if Olostep fails (non-fatal).
 */
async function fetchEvidence(claimText) {
  const task =
    'Search the web for the most recent, authoritative evidence that either supports or ' +
    'contradicts the following factual trading claim. ' +
    'Provide a concise evidence summary (2-3 sentences) and the most relevant source URL.\n\n' +
    'Claim: "' + claimText + '"';

  try {
    const { result, sources } = await answer(task, EVIDENCE_SCHEMA);
    return {
      evidenceSummary: result?.evidenceSummary ?? '',
      sourceUrl:       result?.sourceUrl  ?? sources[0]?.url   ?? null,
      sourceTitle:     result?.sourceTitle ?? sources[0]?.title ?? '',
    };
  } catch {
    return { evidenceSummary: '', sourceUrl: null, sourceTitle: '' };
  }
}

/**
 * Ask Gemini to issue a verdict for each factual claim backed by evidence.
 * Retries once on JSON parse failure.
 */
async function issueVerdicts(factualClaims) {
  const payload = factualClaims.map(({ text, evidenceSummary, sourceUrl }) => ({
    text,
    evidenceSummary: evidenceSummary || '(no evidence found)',
    sourceUrl:       sourceUrl || null,
  }));

  const prompt =
    'You are a strict trading-signal fact-checker with deep forex and crypto market knowledge.\n\n' +
    'For each claim below you are given web evidence. Provide a THOROUGH analysis:\n\n' +
    '- verdict: one of ' + VERDICTS.join(', ') + '\n' +
    '- explanation: 2-3 sentences summarising the verdict and the key evidence\n' +
    '- detailedReasoning: 4-6 sentences of deep analysis — what the evidence says, context, counterarguments, and what a trader should conclude\n' +
    '- confidence: integer 0-100 representing confidence in the verdict\n' +
    '- whatItMeans: 1-2 plain-English sentences on what this verdict means for someone considering acting on this signal\n\n' +
    'Verdict definitions:\n' +
    '- supported:    web evidence clearly backs the claim\n' +
    '- contradicted: web evidence clearly refutes the claim\n' +
    '- unverifiable: no reliable evidence found either way\n' +
    '- speculation:  the claim is a forecast/opinion with no factual basis to check\n' +
    '- red_flag:     manipulative language, impossible promises, or pressure tactics\n\n' +
    'Rules:\n' +
    '- Never accuse a named person; flag the claim, not the person.\n' +
    '- If sourceUrl is null the verdict MUST be "unverifiable" ' +
      'unless the claim is clearly speculation or red_flag.\n' +
    '- When evidence says rates were RAISED or HELD, a claim that rates were CUT must be "contradicted".\n\n' +
    'Claims with evidence (JSON):\n' + JSON.stringify(payload, null, 2) + '\n\n' +
    'Respond with a JSON array in the same order. No prose outside the array.';

  let attempt = 0;
  while (attempt < 2) {
    attempt++;
    try {
      const { result } = await generateJSONWithMeta(prompt, VERDICT_SCHEMA);
      return Array.isArray(result) ? result : [];
    } catch (err) {
      if (err instanceof LLMError && err.code === 'LLM_UNAVAILABLE') throw err;
      if (attempt >= 2) throw err;
    }
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

/**
 * Check a pasted trading signal: split → fetch evidence → verdict → persist.
 * Degrades gracefully if the LLM is unavailable.
 *
 * @param {string} rawSignal
 * @returns {Promise<object>} Plain ClaimCheck document (+ optional warning string)
 */
export async function checkClaims(rawSignal) {
  const trimmed = rawSignal.trim();
  if (!trimmed) throw new Error('Signal text is required');

  let typedClaims;        // [{ text, kind }]
  let llmWarning = null;
  let llmErrorDetail = null;

  // ── Step 1: split ─────────────────────────────────────────────────────────
  try {
    typedClaims = await splitIntoClaims(trimmed);
    if (!typedClaims || typedClaims.length === 0) {
      // Naive sentence split as last resort
      typedClaims = trimmed
        .split(/[.!?]+/)
        .map(s => s.trim())
        .filter(s => s.length > 8)
        .slice(0, 10)
        .map(text => ({ text, kind: ruleKind(text) }));
    }
  } catch (err) {
    llmErrorDetail = `split step: ${err.message}`;
    console.error('[claimsService] split failed:', err.message);
    typedClaims = trimmed
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 8)
      .slice(0, 10)
      .map(text => ({ text, kind: ruleKind(text) }));
    llmWarning = llmErrorDetail;
  }

  if (!typedClaims || typedClaims.length === 0) {
    typedClaims = [{ text: trimmed, kind: ruleKind(trimmed) }];
  }

  // ── Step 2: separate factual from rule-based ──────────────────────────────
  const factualClaims  = typedClaims.filter(c => c.kind === 'factual');
  const ruleClaims     = typedClaims.filter(c => c.kind !== 'factual');

  // ── Step 3: fetch evidence for factual claims ─────────────────────────────
  const factualWithEvidence = await Promise.all(
    factualClaims.map(async c => ({
      ...c,
      ...(await fetchEvidence(c.text)),
    })),
  );

  // ── Step 4: LLM verdicts for factual claims ───────────────────────────────
  let verdictsForFactual = [];
  if (factualWithEvidence.length > 0 && !llmWarning) {
    try {
      const raw = await issueVerdicts(factualWithEvidence);
      verdictsForFactual = factualWithEvidence.map((c, i) => {
        const v = raw[i] ?? {};
        return {
          text:              v.text              ?? c.text,
          verdict:           v.verdict           ?? 'unverifiable',
          explanation:       v.explanation       ?? '',
          detailedReasoning: v.detailedReasoning ?? '',
          confidence:        v.confidence        ?? 50,
          whatItMeans:       v.whatItMeans       ?? '',
          sourceUrl:         c.sourceUrl         ?? null,
          sourceTitle:       c.sourceTitle       ?? '',
          reason:            null,
        };
      });
    } catch (err) {
      llmErrorDetail = (llmErrorDetail ? llmErrorDetail + '; ' : '') + `judge step: ${err.message}`;
      console.error('[claimsService] judge failed:', err.message);
      llmWarning = llmErrorDetail;
      // Degrade: assign rule verdicts to factual claims too
      verdictsForFactual = factualWithEvidence.map(c =>
        ruleVerdict(c.text, c.sourceUrl ? 'factual' : 'factual'),
      );
    }
  } else if (factualWithEvidence.length > 0) {
    // LLM already failed at split — use rule fallback for factual claims too
    verdictsForFactual = factualWithEvidence.map(c => ruleVerdict(c.text, 'factual'));
  }

  // ── Step 5: rule verdicts for non-factual claims (no source URL ever) ─────
  const verdictsForRuleClaims = ruleClaims.map(c => ruleVerdict(c.text, c.kind));

  // ── Step 6: merge in original order ───────────────────────────────────────
  const claimMap = new Map();
  for (const v of [...verdictsForFactual, ...verdictsForRuleClaims]) {
    claimMap.set(v.text, v);
  }
  const claims = typedClaims.map(c => claimMap.get(c.text) ?? ruleVerdict(c.text, c.kind));

  // ── Step 7: persist ────────────────────────────────────────────────────────
  const doc    = await ClaimCheckModel.create({ rawSignal: trimmed, claims });
  const result = doc.toObject();
  if (llmWarning) result.warning = `AI issue — ${llmWarning}`;
  return result;
}
