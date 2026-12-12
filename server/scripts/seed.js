/**
 * seed.js
 * Populates the Glossary collection with beginner forex/crypto terms.
 * Safe to re-run – uses updateOne with upsert so existing entries are not duplicated.
 *
 * Run: node scripts/seed.js
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') });

import mongoose from 'mongoose';
import { env }  from '../src/config/env.js';
import Glossary from '../src/models/Glossary.js';

const TERMS = [
  {
    term: 'Pip',
    definition: 'The smallest standard price move in a forex pair. For most pairs one pip = 0.0001.',
    example: 'EURUSD moving from 1.1000 to 1.1001 is a 1-pip move.',
    tags: ['basics', 'forex'],
  },
  {
    term: 'Lot',
    definition: 'The standard unit of trade size in forex. 1 standard lot = 100,000 units of base currency.',
    example: 'Buying 0.1 lots of EURUSD means you control 10,000 EUR.',
    tags: ['basics', 'position-sizing'],
  },
  {
    term: 'Stop-Loss',
    definition: 'A pre-set order that closes your trade automatically if price moves against you by a defined amount, limiting your loss.',
    example: 'If you buy at 1.1000 with a stop-loss at 1.0950, your maximum loss is 50 pips.',
    tags: ['risk', 'orders'],
  },
  {
    term: 'Risk Percentage',
    definition: 'The fraction of your account balance you are willing to lose on a single trade. Professional traders typically risk 1% or less.',
    example: 'Risking 1% of a $1,000 account means your maximum loss per trade is $10.',
    tags: ['risk', 'position-sizing'],
  },
  {
    term: 'Position Size',
    definition: 'The number of lots (or units) you trade. Calculated from your risk amount and stop-loss distance.',
    example: 'Risk $10, stop-loss 20 pips, pip value $1 → position size = 10 / (20 × 1) = 0.5 lots.',
    tags: ['position-sizing', 'math'],
  },
  {
    term: 'Spread',
    definition: 'The difference between the bid (sell) price and ask (buy) price. This is the broker\'s built-in cost.',
    example: 'If the bid is 1.1000 and the ask is 1.1002, the spread is 2 pips.',
    tags: ['basics', 'costs'],
  },
  {
    term: 'Leverage',
    definition: 'Borrowed capital that lets you control a larger position than your deposit. It amplifies both gains AND losses.',
    example: '100:1 leverage means $100 controls $10,000 – a 1% move against you wipes your deposit.',
    tags: ['risk', 'basics'],
  },
  {
    term: 'Margin',
    definition: 'The deposit held by your broker as collateral while a leveraged position is open.',
    example: 'With 100:1 leverage, opening a $10,000 position requires $100 margin.',
    tags: ['risk', 'basics'],
  },
  {
    term: 'Drawdown',
    definition: 'The peak-to-trough decline in your account balance during a losing streak.',
    example: 'Going from $1,000 to $800 is a 20% drawdown.',
    tags: ['risk', 'performance'],
  },
  {
    term: 'High-Impact Event',
    definition: 'An economic data release or central-bank announcement likely to cause sharp price moves. Examples: NFP, CPI, FOMC.',
    example: 'Non-Farm Payrolls (NFP) is released on the first Friday of each month and regularly moves USD pairs 50-150 pips.',
    tags: ['events', 'fundamentals'],
  },
  {
    term: 'Danger Window',
    definition: 'The period around a high-impact event when volatility and spreads spike. Many experienced traders avoid trading during this window.',
    example: 'A typical danger window for NFP is 30 minutes before release through 1 hour after.',
    tags: ['events', 'risk'],
  },
  {
    term: 'Signal',
    definition: 'A trade recommendation (often shared in groups or channels) telling you when and what to buy or sell. Always verify claims before acting.',
    example: 'A signal saying "BUY XAUUSD at 2000, TP 2050, SL 1980" is an example of a formatted signal.',
    tags: ['basics', 'signals'],
  },
];

async function main() {
  await mongoose.connect(env.MONGODB_URI);
  console.log('[db] Connected');

  let inserted = 0;
  let skipped  = 0;

  for (const term of TERMS) {
    const result = await Glossary.updateOne(
      { term: term.term },
      { $setOnInsert: term },
      { upsert: true },
    );
    if (result.upsertedCount > 0) {
      console.log(`  + ${term.term}`);
      inserted++;
    } else {
      skipped++;
    }
  }

  console.log(`\nSeed complete – ${inserted} inserted, ${skipped} already existed.`);
  await mongoose.disconnect();
}

main().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
