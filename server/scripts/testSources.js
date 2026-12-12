/**
 * testSources.js
 * Smoke-test the Olostep client against each configured news source.
 * Run: node scripts/testSources.js
 *
 * Prints a table showing whether each source was reachable and
 * how many characters of markdown were returned.
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') });

import { scrapeUrl } from '../src/services/olostepClient.js';
import { NEWS_SOURCES } from '../src/config/sources.js';

const PAD = 55;

async function testSource(url) {
  const start = Date.now();
  try {
    const { data } = await scrapeUrl(url, ['markdown']);
    const chars    = data.markdown?.length ?? 0;
    const ms       = Date.now() - start;
    return { url, ok: true, chars, ms, error: null };
  } catch (err) {
    return { url, ok: false, chars: 0, ms: Date.now() - start, error: err.message };
  }
}

async function main() {
  console.log('\nTradeTruth – Olostep source smoke test');
  console.log('='.repeat(70));
  console.log(`${'URL'.padEnd(PAD)} ${'OK'.padEnd(5)} ${'CHARS'.padEnd(8)} MS`);
  console.log('-'.repeat(70));

  for (const url of NEWS_SOURCES) {
    const r = await testSource(url);
    const ok    = r.ok    ? '✓' : '✗';
    const chars = r.ok    ? String(r.chars) : r.error.slice(0, 20);
    console.log(`${url.padEnd(PAD)} ${ok.padEnd(5)} ${chars.padEnd(8)} ${r.ms}ms`);
  }

  console.log('='.repeat(70));
  console.log('Done.\n');
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
