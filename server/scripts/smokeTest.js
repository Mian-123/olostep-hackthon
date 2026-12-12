/**
 * smokeTest.js
 * End-to-end smoke test for every layer of the TradeTruth stack.
 * Run: npm run smoke  (from server/)
 *
 * Each step is independent – a failure does not abort later steps.
 * Prints PASS or FAIL with exact error message and HTTP status where relevant.
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') });

import mongoose from 'mongoose';

// ── pretty printer ────────────────────────────────────────────────────────────

const W = 60;
let stepNum = 0;

function header(title) {
  stepNum++;
  console.log(`\n${'─'.repeat(W)}`);
  console.log(`Step ${stepNum}: ${title}`);
  console.log('─'.repeat(W));
}

function pass(detail = '') {
  console.log(`✅ PASS${detail ? '  →  ' + detail : ''}`);
}

function fail(message, status = null) {
  const statusPart = status != null ? ` [HTTP ${status}]` : '';
  console.log(`❌ FAIL${statusPart}  →  ${message}`);
}

// ── Step 1: Env variables ─────────────────────────────────────────────────────

header('Env variables loaded');
try {
  const required = ['OLOSTEP_API_KEY', 'GEMINI_API_KEY', 'MONGODB_URI'];
  const results  = required.map(key => ({
    key,
    present: typeof process.env[key] === 'string' && process.env[key].length > 0,
  }));

  let allOk = true;
  for (const { key, present } of results) {
    console.log(`  ${present ? '✓' : '✗'} ${key}: ${present ? 'present' : 'MISSING'}`);
    if (!present) allOk = false;
  }

  if (allOk) {
    pass('all required env vars present');
  } else {
    fail('one or more required env vars are missing');
  }
} catch (err) {
  fail(err.message);
}

// ── Step 2: MongoDB connects ──────────────────────────────────────────────────

header('MongoDB connection');
let mongoOk = false;
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  mongoOk = true;
  pass(`connected to ${mongoose.connection.host}`);
} catch (err) {
  fail(err.message);
}

// ── Step 3: Olostep scrape ────────────────────────────────────────────────────

header('Olostep scrape  →  https://www.federalreserve.gov');
try {
  const { scrapeUrl } = await import('../src/services/olostepClient.js');
  const { data } = await scrapeUrl('https://www.federalreserve.gov', ['markdown']);
  const md      = data.markdown ?? '';
  const preview = md.slice(0, 150).replace(/\n/g, ' ');
  pass(`markdown length: ${md.length} chars`);
  console.log(`  preview: "${preview}"`);
} catch (err) {
  fail(err.message, err.status ?? null);
}

// ── Step 4: Olostep answers ───────────────────────────────────────────────────

header('Olostep answer  →  Fed rate decision question');
try {
  const { answer } = await import('../src/services/olostepClient.js');
  const { result, sources } = await answer(
    'What was the most recent Federal Reserve interest rate decision?',
  );

  const text = typeof result === 'string'
    ? result
    : JSON.stringify(result).slice(0, 200);

  pass(`${sources.length} source(s) returned`);
  console.log(`  answer: ${text}`);
} catch (err) {
  fail(err.message, err.status ?? null);
}

// ── Step 5: Gemini structured JSON call ──────────────────────────────────────

header('Gemini structured JSON call');
try {
  const { env }               = await import('../src/config/env.js');
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI     = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const modelName = env.GEMINI_MODEL;

  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0,
      maxOutputTokens: 64,
    },
  });

  const result = await model.generateContent(
    'Return exactly this JSON and nothing else: {"status":"ok"}',
  );
  const raw  = result.response.text().trim();
  const json = JSON.parse(raw);

  pass(`model: ${modelName}`);
  console.log(`  response: ${JSON.stringify(json)}`);
} catch (err) {
  fail(err.message);
}

// ── Step 6: Claim check ───────────────────────────────────────────────────────

header('Claim check  →  gold / guaranteed profit signal + Fed rate claim');
try {
  const { checkClaims } = await import('../src/modules/claims/claimsService.js');

  // 4-claim signal: price prediction, seller promise, factual premise, and a
  // standalone factual macro claim
  const signal =
    'Gold will hit 2800 after the Fed cuts rates. ' +
    '95% accuracy, guaranteed profit. ' +
    'The Fed will cut rates next month.';

  const doc = await checkClaims(signal);

  const redFlags    = doc.claims.filter(c => c.verdict === 'red_flag').length;
  const withSources = doc.claims.filter(c => c.sourceUrl).length;
  pass(
    `${doc.claims.length} claim(s) · ${redFlags} red flag(s) · ` +
    `${withSources} with web sources` +
    (doc.warning ? `\n  ⚠ ${doc.warning}` : ''),
  );
  for (const c of doc.claims) {
    const srcPart    = c.sourceUrl ? `source: ${c.sourceUrl.slice(0, 60)}` : 'no web source';
    const reasonPart = c.reason    ? `reason: ${c.reason.slice(0, 60)}`    : '';
    console.log(`  [${c.verdict.padEnd(14)}] ${c.text.slice(0, 65).replace(/\n/g, ' ')}`);
    console.log(`               ${srcPart}`);
    if (reasonPart) console.log(`               ${reasonPart}`);
  }
} catch (err) {
  fail(err.message, err.status ?? null);
}

// ── Step 7: Trade Ready ───────────────────────────────────────────────────────

header('Trade Ready  →  risky inputs (no stop-loss, 10% risk, 1:500 leverage)');
try {
  const { evaluateTradeReadiness } = await import('../src/modules/tradeReady/tradeReadyService.js');
  const result = await evaluateTradeReadiness({
    instrument:     'XAUUSD',
    accountBalance: 200,
    riskAmount:     20,     // 10% of account
    stopLossPips:   20,
    leverage:       500,
    hasSetStopLoss: false,
  });

  pass(
    `verdict: ${result.verdict}  |  riskPct: ${result.riskPct}%  |  lots: ${result.positionSizeLots}`,
  );

  const failing = result.flags.filter(f => !f.passed);
  const passing = result.flags.filter(f =>  f.passed);
  console.log(`  ${failing.length} flag(s) triggered, ${passing.length} passed:`);
  for (const f of failing) {
    console.log(`    ✗ [${f.level.padEnd(7)}] ${f.label}`);
    console.log(`               ${f.explanation}`);
  }
  if (result.summary) {
    console.log(`  summary: ${result.summary.replace(/\n/g, ' ').slice(0, 120)}`);
  }
} catch (err) {
  fail(err.message);
}

// ── Step 8: GET /api/health ───────────────────────────────────────────────────

header('GET /api/health  →  running server on localhost:4000');
try {
  const port = process.env.PORT ?? 4000;
  const res  = await fetch(`http://localhost:${port}/api/health`);
  const json = await res.json();

  if (res.ok && json.ok) {
    pass(`HTTP ${res.status}  →  ${JSON.stringify(json)}`);
  } else {
    fail(`unexpected response: ${JSON.stringify(json)}`, res.status);
  }
} catch (err) {
  // ECONNREFUSED means server isn't running – make that obvious
  const msg = err.cause?.code === 'ECONNREFUSED'
    ? 'server is not running on localhost:4000 – start it with "npm run dev" first'
    : err.message;
  fail(msg);
}

// ── Teardown ──────────────────────────────────────────────────────────────────

console.log(`\n${'═'.repeat(W)}`);
console.log('Smoke test complete.');
console.log('═'.repeat(W) + '\n');

if (mongoOk) {
  await mongoose.disconnect();
}
