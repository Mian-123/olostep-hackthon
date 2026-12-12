/**
 * routes/index.js
 * Mounts all feature routers under /api and adds a global error handler.
 */

import { Router } from 'express';
import briefingRouter   from '../modules/briefing/briefingRouter.js';
import eventsRouter     from '../modules/events/eventsRouter.js';
import claimsRouter     from '../modules/claims/claimsRouter.js';
import tradeReadyRouter from '../modules/tradeReady/tradeReadyRouter.js';

const api = Router();

api.use('/briefing',    briefingRouter);
api.use('/events',      eventsRouter);
api.use('/claims',      claimsRouter);
api.use('/trade-ready', tradeReadyRouter);

/** Health-check – useful for quick smoke tests. */
api.get('/health', (_req, res) => res.json({ ok: true, service: 'tradetruth-api' }));

export default api;
