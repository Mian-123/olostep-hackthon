/**
 * briefingService.js
 * Scrapes Forex Factory, ForexLive, FXStreet → Gemini extracts:
 *  - Market trends (forex + crypto)
 *  - High-impact speeches & central bank statements
 *  - Key economic events affecting markets
 *  - Latest Forex Factory news
 * Each item carries a full plain-English explanation so beginners understand WHY it matters.
 */

import { scrapeUrl } from '../../services/olostepClient.js';
import { generateJSON, SchemaType } from '../../services/llm.js';
import BriefingModel from '../../models/Briefing.js';
import { INSTRUMENTS, NEWS_SOURCES } from '../../config/sources.js';

// ── Gemini schema ─────────────────────────────────────────────────────────────

const EXTRACT_SCHEMA = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      headline:       { type: SchemaType.STRING },
      summary:        { type: SchemaType.STRING },
      explanation:    { type: SchemaType.STRING },
      category:       { type: SchemaType.STRING, enum: ['trend', 'speech', 'event', 'news', 'crypto'] },
      label:          { type: SchemaType.STRING, enum: ['fact', 'expectation', 'opinion'] },
      marketImpact:   { type: SchemaType.STRING, enum: ['bullish_usd', 'bearish_usd', 'bullish_crypto', 'bearish_crypto', 'mixed', 'neutral'] },
      affectedPairs:  { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
      instruments:    { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
      sourceUrl:      { type: SchemaType.STRING },
      sourceTitle:    { type: SchemaType.STRING },
      importance:     { type: SchemaType.STRING, enum: ['high', 'medium', 'low'] },
    },
    required: ['headline', 'summary', 'explanation', 'category', 'label', 'sourceUrl', 'importance'],
  },
};

// ── helpers ───────────────────────────────────────────────────────────────────

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function safeStr(val) {
  if (val == null) return '';
  const s = String(val);
  if (s.includes('[native code]') || s.startsWith('function ')) return '';
  return s.trim();
}

async function scrapeSource(url) {
  try {
    const { data } = await scrapeUrl(url, ['markdown']);
    const md = data.markdown ?? '';
    return { url, content: md.slice(0, 8000) };
  } catch (err) {
    console.warn(`[briefing] scrape failed for ${url}: ${err.message}`);
    return { url, content: '' };
  }
}

async function extractArticles(scraped) {
  const sourceBlocks = scraped
    .filter(s => s.content.length > 100)
    .map(s => `=== SOURCE: ${s.url} ===\n${s.content}`)
    .join('\n\n');

  if (!sourceBlocks) return [];

  const prompt =
    'You are a senior forex and crypto market analyst writing for both experienced traders and beginners.\n\n' +
    'From the scraped content below, extract up to 20 items covering:\n' +
    '1. TRENDS – current directional trends in major forex pairs and crypto\n' +
    '2. SPEECHES – central bank speeches, Fed/ECB/BOJ statements, and what they signal\n' +
    '3. EVENTS – economic data releases, NFP, CPI, GDP etc that moved or will move markets\n' +
    '4. NEWS – breaking forex/crypto news from Forex Factory and other sources\n' +
    '5. CRYPTO – Bitcoin, altcoin market developments\n\n' +
    'For each item provide ALL of these fields:\n' +
    '- headline: clear, specific title (not a URL, not navigation text)\n' +
    '- summary: 2-3 sentence factual summary of what happened\n' +
    '- explanation: 3-5 sentence plain-English explanation of WHY this matters to forex/crypto traders, what it means for market direction, and what to watch next\n' +
    '- category: one of "trend", "speech", "event", "news", "crypto"\n' +
    '- label: "fact" (confirmed data), "expectation" (forecast), or "opinion" (analyst view)\n' +
    '- marketImpact: one of "bullish_usd", "bearish_usd", "bullish_crypto", "bearish_crypto", "mixed", "neutral"\n' +
    '- affectedPairs: array of forex/crypto pairs most affected, e.g. ["EURUSD","XAUUSD","BTCUSD"]\n' +
    '- instruments: subset of ' + JSON.stringify(INSTRUMENTS) + '\n' +
    '- sourceUrl: full https:// URL of the source\n' +
    '- sourceTitle: publication name\n' +
    '- importance: "high", "medium", or "low"\n\n' +
    'Rules:\n' +
    '- Prioritise HIGH importance items first\n' +
    '- Skip navigation links, ads, cookie notices, subscription prompts\n' +
    '- Every explanation must be useful to a trader — no filler\n' +
    '- Return JSON array only. No prose outside the array.\n\n' +
    sourceBlocks;

  try {
    const items = await generateJSON(prompt, EXTRACT_SCHEMA);
    return Array.isArray(items) ? items : [];
  } catch (err) {
    console.error('[briefing] Gemini extraction failed:', err.message);
    return [];
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

export async function getDailyBriefing() {
  const date = todayUTC();

  const cached = await BriefingModel.findOne({ date }).lean();
  if (cached) {
    const corrupt = cached.items?.some(
      item => !item.headline
           || item.headline.includes('[native code]')
           || item.headline.startsWith('function '),
    );
    if (!corrupt) return cached;
    await BriefingModel.deleteOne({ date });
  }

  const scraped  = await Promise.all(NEWS_SOURCES.map(scrapeSource));
  const rawItems = await extractArticles(scraped);

  const items = rawItems
    .map(item => ({
      headline:      safeStr(item.headline),
      summary:       safeStr(item.summary),
      explanation:   safeStr(item.explanation),
      category:      item.category    ?? 'news',
      label:         ['fact','expectation','opinion'].includes(item.label) ? item.label : 'fact',
      marketImpact:  item.marketImpact ?? 'neutral',
      affectedPairs: Array.isArray(item.affectedPairs) ? item.affectedPairs : [],
      instruments:   (item.instruments ?? []).filter(i => INSTRUMENTS.includes(i)),
      sourceUrl:     safeStr(item.sourceUrl),
      sourceTitle:   safeStr(item.sourceTitle),
      importance:    item.importance  ?? 'medium',
    }))
    .filter(item =>
      item.headline &&
      item.sourceUrl.startsWith('http') &&
      !item.headline.includes('[native code]'),
    );

  if (items.length === 0) {
    throw new Error('Could not extract news. Check server logs for scrape/Gemini errors.');
  }

  const doc = await BriefingModel.findOneAndUpdate(
    { date },
    { date, items },
    { upsert: true, new: true, lean: true },
  );

  return doc;
}
