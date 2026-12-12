/**
 * claimsRouter.js
 * POST /api/claims  – check a pasted trading signal
 * GET  /api/claims/:id – retrieve a previous check by MongoDB _id
 */

import { Router } from 'express';
import { z } from 'zod';
import { checkClaims } from './claimsService.js';
import ClaimCheckModel from '../../models/ClaimCheck.js';

const router = Router();

const checkBodySchema = z.object({
  signal: z.string().min(10, 'Signal must be at least 10 characters'),
});

// POST /api/claims
router.post('/', async (req, res) => {
  try {
    const parsed = checkBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: parsed.error.flatten().fieldErrors });
    }

    const result = await checkClaims(parsed.data.signal);
    return res.status(201).json({ ok: true, data: result });
  } catch (err) {
    console.error('[claimsRouter] unhandled error:', err.message, err.stack);
    if (!res.headersSent) {
      return res.status(500).json({ ok: false, error: err.message ?? 'Claim check failed' });
    }
  }
});

// GET /api/claims/:id
router.get('/:id', async (req, res) => {
  try {
    const doc = await ClaimCheckModel.findById(req.params.id).lean();
    if (!doc) return res.status(404).json({ ok: false, error: 'Not found' });
    return res.json({ ok: true, data: doc });
  } catch (err) {
    if (!res.headersSent) {
      return res.status(500).json({ ok: false, error: err.message ?? 'Lookup failed' });
    }
  }
});

export default router;
