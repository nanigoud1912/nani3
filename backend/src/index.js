import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import pkg from 'pg';

const { Pool } = pkg;

const app = express();
const port = process.env.PORT || 4000;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL missing in .env');
}
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET missing in .env');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function ensureSchema() {
  await pool.query('create extension if not exists "uuid-ossp";');
  await pool.query(`
    create table if not exists users (
      id uuid primary key default uuid_generate_v4(),
      email text unique not null,
      created_at timestamptz not null default now()
    );
  `);
}

const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: allowedOrigin,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/auth/login', async (req, res) => {
  const { email } = req.body ?? {};
  if (!email) return res.status(400).json({ error: 'Email required' });
  try {
    await pool.query(
      'insert into users(email) values($1) on conflict(email) do nothing',
      [email]
    );
    const token = jwt.sign({ sub: email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Login failed' });
  }
});

function auth(req, res, next) {
  const bearer = req.headers.authorization?.split(' ')[1];
  const token = req.cookies.token || bearer;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

app.get('/api/me', auth, (req, res) => {
  res.json({ user: req.user });
});

app.get('/api/users', auth, async (req, res) => {
  const { rows } = await pool.query(
    'select id, email, created_at from users order by created_at desc limit 20'
  );
  res.json(rows);
});

ensureSchema()
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((err) => {
    console.error('Startup error', err);
    process.exit(1);
  });