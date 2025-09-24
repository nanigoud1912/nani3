import express from 'express';
import { runQuery } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { upsertProgressSchema } from '../utils/validators.js';

const router = express.Router();

router.get('/my', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { rows } = await runQuery(
      `SELECT up.module_id,
              m.title AS module_title,
              up.progress_percent,
              up.score,
              up.status,
              up.last_accessed_at,
              up.completed_at
       FROM user_progress up
       JOIN modules m ON m.id = up.module_id
       WHERE up.user_id = $1
       ORDER BY up.last_accessed_at DESC NULLS LAST`,
      [userId]
    );
    return res.json({ progress: rows });
  } catch {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const parsed = upsertProgressSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid input', errors: parsed.error.flatten() });
    }
    const userId = req.user.id;
    const { module_id, progress_percent, score, status } = parsed.data;
    const { rows } = await runQuery(
      `INSERT INTO user_progress (user_id, module_id, progress_percent, score, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, module_id)
       DO UPDATE SET progress_percent = EXCLUDED.progress_percent,
                     score = EXCLUDED.score,
                     status = EXCLUDED.status,
                     last_accessed_at = NOW(),
                     completed_at = CASE WHEN EXCLUDED.status = 'completed' THEN NOW() ELSE NULL END
       RETURNING user_id, module_id, progress_percent, score, status, last_accessed_at, completed_at`,
      [userId, module_id, progress_percent, score ?? null, status]
    );
    return res.status(201).json({ progress: rows[0] });
  } catch {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;