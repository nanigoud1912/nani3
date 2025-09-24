import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { runQuery } from '../db/pool.js';

export function createJwtToken(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    const decoded = jwt.verify(token, config.jwtSecret);
    const { rows } = await runQuery(
      'SELECT id, email, full_name, role, created_at FROM users WHERE id = $1',
      [decoded.sub]
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Invalid token user' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireRole(requiredRole) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    if (req.user.role !== requiredRole) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    return next();
  };
}