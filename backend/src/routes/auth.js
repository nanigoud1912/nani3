import express from 'express';
import bcrypt from 'bcryptjs';
import { runQuery } from '../db/pool.js';
import { createJwtToken, requireAuth } from '../middleware/auth.js';
import { signupSchema, loginSchema } from '../utils/validators.js';
import { config } from '../config.js';

const router = express.Router();

router.post('/signup', async (req, res) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid input', errors: parsed.error.flatten() });
    }
    const { full_name, email, password } = parsed.data;
    const existing = await runQuery('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ message: 'Email already in use' });
    }
    const salt = bcrypt.genSaltSync(config.bcryptSaltRounds);
    const password_hash = bcrypt.hashSync(password, salt);
    const insert = await runQuery(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, email, full_name, role, created_at`,
      [full_name, email.toLowerCase(), password_hash]
    );
    const user = insert.rows[0];
    const token = createJwtToken({ sub: user.id, email: user.email, role: user.role });
    return res.status(201).json({ token, user });
  } catch (err) {
    console.error('Signup error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid input', errors: parsed.error.flatten() });
    }
    const { email, password } = parsed.data;
    const result = await runQuery(
      'SELECT id, email, full_name, role, password_hash FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const valid = bcrypt.compareSync(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = createJwtToken({ sub: user.id, email: user.email, role: user.role });
    delete user.password_hash;
    return res.json({ token, user });
  } catch (err) {
    console.error('Login error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user });
});

export default router;