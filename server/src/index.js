/**
 * index.js
 * Express app entry point.
 * Connects to MongoDB, then starts the HTTP server.
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') });

import express  from 'express';
import cors     from 'cors';
import mongoose from 'mongoose';
import { env }  from './config/env.js';
import api      from './routes/index.js';

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────

app.use('/api', api);

// ── Global error handler ──────────────────────────────────────────────────────

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status  = Number.isInteger(err.status ?? err.statusCode) ? (err.status ?? err.statusCode) : 500;
  const message = err.message ?? 'Internal server error';
  console.error(`[error] ${status} – ${message}`, err.stack ?? '');
  if (res.headersSent) return;
  res.status(status).json({ ok: false, error: message });
});

// ── Boot ──────────────────────────────────────────────────────────────────────

async function start() {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('[db] Connected to MongoDB');

    app.listen(env.PORT, () => {
      console.log(`[server] TradeTruth API listening on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('[boot] Failed to start server:', err);
    process.exit(1);
  }
}

start();
