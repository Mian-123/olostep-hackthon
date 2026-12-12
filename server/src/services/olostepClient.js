/**
 * olostepClient.js
 * Thin wrapper around the Olostep REST API.
 * All public functions return a normalised { data, meta } envelope.
 *
 * API base: https://api.olostep.com
 * Auth:     Authorization: Bearer <OLOSTEP_API_KEY>
 *
 * Endpoints used
 *   POST /v1/scrapes          – scrapeUrl
 *   POST /v1/batches          – batchScrape (create)
 *   GET  /v1/batches/:id      – batchScrape (poll)
 *   GET  /v1/batches/:id/items – batchScrape (collect results)
 *   GET  /v1/retrieve         – batchScrape (fetch item content)
 *   POST /v1/answers          – answer
 *   POST /v1/maps             – mapSite
 */

import { env } from '../config/env.js';

const BASE = 'https://api.olostep.com';
const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_RETRIES = 3;
const POLL_INTERVAL_MS = 5_000;
const BATCH_TIMEOUT_MS = 30 * 60 * 1_000; // 30 min max

// ── helpers ──────────────────────────────────────────────────────────────────

function authHeaders() {
  return {
    'Authorization': `Bearer ${env.OLOSTEP_API_KEY}`,
    'Content-Type': 'application/json',
  };
}

/** Sleep for ms milliseconds. */
function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/**
 * Fetch with timeout + exponential-backoff retry.
 * Retries on 429, 5xx, and network errors.
 */
async function fetchWithRetry(url, options = {}, attempt = 1) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...fetchOpts } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url, { ...fetchOpts, signal: controller.signal });
  } catch (err) {
    clearTimeout(timer);
    if (attempt >= MAX_RETRIES) throw new OlostepError('Network error', 0, err.message);
    const delay = 500 * 2 ** (attempt - 1);
    await sleep(delay);
    return fetchWithRetry(url, options, attempt + 1);
  }
  clearTimeout(timer);

  if (res.status === 429 || res.status >= 500) {
    if (attempt >= MAX_RETRIES) {
      const body = await res.text();
      throw new OlostepError(`HTTP ${res.status}`, res.status, body);
    }
    const retryAfter = Number(res.headers.get('Retry-After') || 0);
    const delay = retryAfter * 1000 || 500 * 2 ** (attempt - 1);
    await sleep(delay);
    return fetchWithRetry(url, options, attempt + 1);
  }

  return res;
}

/** POST helper – returns parsed JSON or throws OlostepError. */
async function post(path, body, opts = {}) {
  const res = await fetchWithRetry(`${BASE}${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
    ...opts,
  });
  const json = await res.json();
  if (!res.ok) throw new OlostepError(json?.error?.message || 'Request failed', res.status, json);
  return json;
}

/** GET helper – returns parsed JSON or throws OlostepError. */
async function get(path, opts = {}) {
  const res = await fetchWithRetry(`${BASE}${path}`, {
    method: 'GET',
    headers: authHeaders(),
    ...opts,
  });
  const json = await res.json();
  if (!res.ok) throw new OlostepError(json?.error?.message || 'Request failed', res.status, json);
  return json;
}

// ── Error class ───────────────────────────────────────────────────────────────

export class OlostepError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.name = 'OlostepError';
    this.status = status;
    this.detail = detail;
  }
}

// ── normalise helpers ─────────────────────────────────────────────────────────

/** Normalise a scrape API response into { data, meta }. */
function normaliseScrape(raw) {
  return {
    data: {
      markdown: raw.result?.markdown_content ?? null,
      html:     raw.result?.html_content     ?? null,
      text:     raw.result?.text_content     ?? null,
      json:     raw.result?.json_content     ?? null,
      links:    raw.result?.links_on_page    ?? [],
      metadata: raw.result?.page_metadata    ?? {},
    },
    meta: { id: raw.id, hostedUrls: {
      markdown:   raw.result?.markdown_hosted_url   ?? null,
      html:       raw.result?.html_hosted_url       ?? null,
      text:       raw.result?.text_hosted_url       ?? null,
      json:       raw.result?.json_hosted_url       ?? null,
      screenshot: raw.result?.screenshot_hosted_url ?? null,
    }},
  };
}

/** Normalise an answer API response into { result, sources }. */
function normaliseAnswer(raw) {
  let result = raw.result?.json_content ?? null;
  if (typeof result === 'string') {
    try { result = JSON.parse(result); } catch { /* leave as string */ }
  }
  return {
    result,
    sources: (raw.result?.sources ?? []).map(s => ({
      url:   s.url   ?? s.link ?? null,
      title: s.title ?? null,
    })),
    meta: { id: raw.id },
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Scrape a single URL.
 *
 * @param {string}   url
 * @param {string[]} formats  – e.g. ['markdown','html','text']
 * @param {object}   [options] – extra fields forwarded to the API
 * @returns {{ data, meta }}
 */
export async function scrapeUrl(url, formats = ['markdown'], options = {}) {
  const raw = await post('/v1/scrapes', {
    url_to_scrape: url,
    formats,
    ...options,
  });
  return normaliseScrape(raw);
}

/**
 * Batch-scrape a list of URLs.
 *
 * @param {string[]} urls
 * @param {string[]} formats
 * @param {object}   [options]
 * @param {boolean}  [options.returnBatchId] – resolve immediately with { batchId }
 * @returns {{ items: Array<{ url, customId, data, meta }> } | { batchId: string }}
 */
export async function batchScrape(urls, formats = ['markdown'], options = {}) {
  const { returnBatchId = false, ...apiOptions } = options;

  // Build items array – each needs a url and optional custom_id
  const items = urls.map(url => ({ url }));

  const created = await post('/v1/batches', {
    items,
    formats,
    ...apiOptions,
  });

  const batchId = created.id;

  if (returnBatchId) {
    return { batchId };
  }

  return pollBatchUntilComplete(batchId, formats);
}

/**
 * Poll a batch by ID until completed, then collect all item content.
 * Exported so callers with a saved batchId can resume polling.
 *
 * @param {string}   batchId
 * @param {string[]} formats
 * @returns {{ batchId, items }}
 */
export async function pollBatch(batchId, formats = ['markdown']) {
  return pollBatchUntilComplete(batchId, formats);
}

async function pollBatchUntilComplete(batchId, formats) {
  const deadline = Date.now() + BATCH_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const status = await get(`/v1/batches/${batchId}`);
    if (status.status === 'completed') break;
    if (status.status === 'failed') {
      throw new OlostepError(`Batch ${batchId} failed`, 0, status);
    }
    await sleep(POLL_INTERVAL_MS);
  }

  // Paginate through completed items
  const allItems = [];
  let cursor;
  do {
    const params = new URLSearchParams({ status: 'completed', limit: '10000' });
    if (cursor !== undefined) params.set('cursor', String(cursor));
    const page = await get(`/v1/batches/${batchId}/items?${params}`);
    for (const item of page.items ?? []) {
      // Fetch actual content via retrieve_id
      const content = await retrieveItem(item.retrieve_id, formats);
      allItems.push({
        url:      item.url      ?? null,
        customId: item.custom_id ?? null,
        data:     content.data,
        meta:     { ...content.meta, batchId, itemId: item.id },
      });
    }
    cursor = page.cursor;
  } while (cursor !== undefined);

  return { batchId, items: allItems };
}

/** Retrieve content for a single batch item via its retrieve_id. */
async function retrieveItem(retrieveId, formats) {
  const params = new URLSearchParams({
    retrieve_id: retrieveId,
    formats: JSON.stringify(formats),
  });
  const raw = await get(`/v1/retrieve?${params}`);
  return normaliseScrape(raw);
}

/**
 * Ask a question and get an AI answer with source citations.
 *
 * @param {string} task        – the question or data-enrichment task
 * @param {object} [jsonSchema] – optional JSON shape for structured output
 * @returns {{ result, sources[], meta }}
 */
export async function answer(task, jsonSchema = null) {
  const body = { task };
  if (jsonSchema) body.json_format = jsonSchema;

  const raw = await post('/v1/answers', body);
  return normaliseAnswer(raw);
}

/**
 * Map all URLs on a website.
 *
 * @param {string} websiteUrl
 * @param {object} [options]  – include_urls, exclude_urls, top_n, search_query, include_subdomain
 * @returns {{ urls: string[], urlsCount: number, cursor?: number, meta }}
 */
export async function mapSite(websiteUrl, options = {}) {
  const raw = await post('/v1/maps', {
    url: websiteUrl,
    ...options,
  });
  return {
    urls:      raw.urls      ?? [],
    urlsCount: raw.urls_count ?? 0,
    cursor:    raw.cursor    ?? null,
    meta:      { id: raw.id },
  };
}
