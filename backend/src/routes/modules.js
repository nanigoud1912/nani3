import express from 'express';
import { runQuery } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { createModuleSchema } from '../utils/validators.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const { rows } = await runQuery(
      `SELECT id, title, description, difficulty, region, is_published, created_at, updated_at
       FROM modules
       WHERE is_published = true
       ORDER BY created_at DESC`
    );
    return res.json({ modules: rows });
  } catch {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await runQuery(
      `SELECT id, title, description, difficulty, region, is_published, created_at, updated_at
       FROM modules WHERE id = $1`,
      [id]
    );
    const moduleRow = rows[0];
    if (!moduleRow) return res.status(404).json({ message: 'Module not found' });
    return res.json({ module: moduleRow });
  } catch {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const parsed = createModuleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid input', errors: parsed.error.flatten() });
    }
    const { title, description, difficulty, region, is_published } = parsed.data;
    const { rows } = await runQuery(
      `INSERT INTO modules (title, description, difficulty, region, is_published)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, description, difficulty, region, is_published, created_at, updated_at`,
      [title, description, difficulty, region, is_published]
    );
    return res.status(201).json({ module: rows[0] });
  } catch {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;