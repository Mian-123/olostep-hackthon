/**
 * eventsService.js
 * Fetches upcoming high-impact events, enriches each with:
 *  - Forex market behavior forecast (what direction and why)
 *  - Crypto market behavior forecast
 *  - Impact score 1-10
 *  - Daily alert text (plain English warning for traders)
 *  - Danger window
 *  - Prior outcomes
 */

import { answer } from '../../services/olostepClient.js';
import { generateJSON, SchemaType } from '../../services/llm.js';
import EventModel from '../../models/Event.js';

const RAW_EVENTS_SCHEMA = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      name:        { type: SchemaType.STRING },
      eventDate:   { type: SchemaType.STRING },
      currency:    { type: SchemaType.STRING },
      impact:      { type: SchemaType.STRING, enum: ['low','medium','high'] },
      sourceUrl:   { type: SchemaType.STRING },
      sourceTitle: { type: SchemaType.STRING },
    },
    required: ['name','eventDate','currency','sourceUrl'],
  },
};

const ENRICHMENT_SCHEMA = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      name:              { type: SchemaType.STRING },
      dangerWindow:      { type: SchemaType.STRING },
      description:       { type: SchemaType.STRING },
      impactScore:       { type: SchemaType.NUMBER },
      forexForecast:     { type: SchemaType.STRING },
      cryptoForecast:    { type: SchemaType.STRING },
      dailyAlert:        { type: SchemaType.STRING },
      affectedPairs:     { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
      priorOutcomes: {
        type: SchemaType.ARRAY,
        items: {
          type: SchemaType.OBJECT,
          properties: {
            date:      { type: SchemaType.STRING },
            summary:   { type: SchemaType.STRING },
            sourceUrl: { type: SchemaType.STRING },
          },
          required: ['date','summary'],
        },
      },
    },
    required: ['name','dangerWindow','description','impactScore','forexForecast','cryptoForecast','dailyAlert','priorOutcomes'],
  },
};

function weekWindow() {
  const now = new Date();
  const end = new Date(now);
  end.setDate(end.getDate() + 7);
  return { from: now.toISOString(), to: end.toISOString() };
}

async function fetchRawEvents() {
  const { from, to } = weekWindow();
  const task =
    `Search for high-impact economic calendar events scheduled between ${from} and ${to}. ` +
    'Focus on events affecting forex (USD, EUR, GBP, JPY, CHF) and crypto (BTC). ' +
    'Include: Fed/ECB/BOJ decisions, NFP, CPI, GDP, FOMC, central bank speeches, PMI. ' +
    'Return up to 25 events with name, exact eventDate (ISO-8601), currency, impact (low/medium/high), source URL.';

  const { result, sources } = await answer(task, RAW_EVENTS_SCHEMA);
  const items = Array.isArray(result) ? result : [];
  return items.map((item, i) => ({
    ...item,
    sourceUrl:   item.sourceUrl   ?? sources[i]?.url   ?? '',
    sourceTitle: item.sourceTitle ?? sources[i]?.title ?? '',
  })).filter(e => e.sourceUrl);
}

async function enrichEvents(events) {
  const prompt =
    'You are a senior market risk analyst for forex and crypto traders.\n\n' +
    'For each upcoming economic event below, provide a DETAILED enrichment:\n\n' +
    '- dangerWindow: exact trading danger window (e.g. "30 min before through 1 hr after release")\n' +
    '- description: 2-3 sentence explanation of this event and why markets watch it closely\n' +
    '- impactScore: integer 1-10 (10 = market-moving like NFP/FOMC, 1 = minimal)\n' +
    '- forexForecast: 2-3 sentences describing HOW forex markets typically behave around this event — which pairs move, in which direction, and why (e.g. "A higher-than-expected reading is bullish USD, causing EURUSD to drop and USDJPY to rise...")\n' +
    '- cryptoForecast: 2-3 sentences on how this event typically affects crypto — does BTC rally or sell off? Why? What is the correlation mechanism?\n' +
    '- dailyAlert: a single clear alert sentence a trader should read before opening any position today (e.g. "⚠️ NFP at 13:30 UTC — avoid new EURUSD positions 30 min before; expect 50-150 pip moves.")\n' +
    '- affectedPairs: array of forex/crypto pairs most affected\n' +
    '- priorOutcomes: array of up to 3 past instances (date YYYY-MM-DD, 1-sentence what happened to markets)\n\n' +
    'Events:\n' + JSON.stringify(events.map(({ name, eventDate, currency }) => ({ name, eventDate, currency })), null, 2) + '\n\n' +
    'Return JSON array in same order. No prose outside the array.';

  return generateJSON(prompt, ENRICHMENT_SCHEMA);
}

export async function getUpcomingEvents() {
  const { from, to } = weekWindow();

  const cached = await EventModel.find({
    eventDate: { $gte: new Date(from), $lte: new Date(to) },
  }).lean().sort({ eventDate: 1 });

  if (cached.length > 0) return cached;

  const rawEvents = await fetchRawEvents();
  if (rawEvents.length === 0) return [];

  const enriched = await enrichEvents(rawEvents);

  const docs = await Promise.all(
    rawEvents.map(async (raw, i) => {
      const extra = enriched[i] ?? {};
      return EventModel.findOneAndUpdate(
        { name: raw.name, eventDate: new Date(raw.eventDate) },
        {
          name:           raw.name,
          eventDate:      new Date(raw.eventDate),
          currency:       raw.currency,
          impact:         raw.impact ?? 'high',
          dangerWindow:   extra.dangerWindow   ?? '',
          description:    extra.description    ?? '',
          impactScore:    extra.impactScore    ?? 5,
          forexForecast:  extra.forexForecast  ?? '',
          cryptoForecast: extra.cryptoForecast ?? '',
          dailyAlert:     extra.dailyAlert     ?? '',
          affectedPairs:  extra.affectedPairs  ?? [],
          priorOutcomes:  (extra.priorOutcomes ?? []).map(p => ({
            date: p.date, summary: p.summary, sourceUrl: p.sourceUrl ?? '',
          })),
          sourceUrl:   raw.sourceUrl,
          sourceTitle: raw.sourceTitle ?? '',
        },
        { upsert: true, new: true, lean: true },
      );
    }),
  );

  return docs.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
}
