/**
 * eventsRouter.js
 * GET /api/events  – return upcoming high-impact events for the next 7 days
 */

import { Router } from 'express';
import { getUpcomingEvents } from './eventsService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const events = await getUpcomingEvents();
    return res.json({ ok: true, data: events });
  } catch (err) {
    console.error('[eventsRouter]', err.message);
    if (!res.headersSent) {
      return res.status(500).json({ ok: false, error: err.message ?? 'Events unavailable' });
    }
  }
});

export default router;
