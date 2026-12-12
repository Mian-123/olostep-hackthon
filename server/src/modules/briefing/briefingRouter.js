/**
 * briefingRouter.js
 * GET /api/briefing  – return today's labelled news briefing
 */

import { Router } from 'express';
import { getDailyBriefing } from './briefingService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const briefing = await getDailyBriefing();
    return res.json({ ok: true, data: briefing });
  } catch (err) {
    console.error('[briefingRouter]', err.message);
    if (!res.headersSent) {
      return res.status(500).json({ ok: false, error: err.message ?? 'Briefing unavailable' });
    }
  }
});

export default router;
