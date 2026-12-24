import express from 'express';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { authenticate, signToken, toPublicUser } from '../middleware/auth.js';
import {
  isPlainObject,
  normalizeEmail,
  normalizeText,
  validateEmail,
  validateName,
  validatePassword,
} from '../lib/validation.js';

const router = express.Router();

// A valid bcrypt hash used only to keep login timing similar when the email
// does not exist. It does not belong to any account.
const DUMMY_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

function readBody(req) {
  return isPlainObject(req.body) ? req.body : {};
}

// POST /api/auth/register
// New accounts are always participants. A role in the request is ignored.
router.post('/register', async (req, res, next) => {
  const body = readBody(req);

  const name = normalizeText(body.name);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  const fields = {};
  const nameError = validateName(name);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);

  if (nameError) fields.name = nameError;
  if (emailError) fields.email = emailError;
  if (passwordError) fields.password = passwordError;

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the form fields.', fields });
  }

  try {
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        fields: { email: 'This email is already registered.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

    // role is hard-coded here. It is not read from the request.
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'participant')
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash]
    );

    const user = toPublicUser(rows[0]);
    return res.status(201).json({ token: signToken(user), user });
  } catch (error) {
    if (error?.code === '23505') {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        fields: { email: 'This email is already registered.' },
      });
    }
    return next(error);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  const body = readBody(req);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  const fields = {};
  if (!email) fields.email = 'Email is required.';
  else if (validateEmail(email)) fields.email = 'Enter a valid email address.';
  if (!password) fields.password = 'Password is required.';

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Enter your email and password.', fields });
  }

  try {
    const { rows } = await query(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1',
      [email]
    );

    if (rows.length === 0) {
      // Do a throwaway compare so a missing email takes a similar time.
      await bcrypt.compare(password, DUMMY_HASH);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const row = rows[0];
    const passwordMatches = await bcrypt.compare(password, row.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = toPublicUser(row);
    return res.json({ token: signToken(user), user });
  } catch (error) {
    return next(error);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
