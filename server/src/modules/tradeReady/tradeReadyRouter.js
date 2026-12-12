/**
 * tradeReadyRouter.js
 * POST /api/trade-ready  – evaluate beginner trade readiness (no buy/sell advice)
 */

import { Router } from 'express';
import { evaluateTradeReadiness, TradeInputSchema } from './tradeReadyService.js';

const router = Router();

// POST /api/trade-ready
router.post('/', async (req, res, next) => {
  try {
    const parsed = TradeInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: parsed.error.flatten().fieldErrors });
    }

    const result = await evaluateTradeReadiness(parsed.data);
    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
