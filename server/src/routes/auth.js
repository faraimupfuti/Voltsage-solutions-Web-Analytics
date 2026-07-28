const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET || 'change-me',
    { expiresIn: '30d' }
  );
  res.json({ token, email: user.email });
});

// POST /api/auth/bootstrap
// One-time setup: creates the first (and only expected) admin user.
// Locks itself once a user already exists, so it's safe to leave deployed.
router.post('/bootstrap', async (req, res) => {
  const { rows: existing } = await db.query('SELECT id FROM users LIMIT 1');
  if (existing.length > 0) {
    return res.status(403).json({ error: 'An admin user already exists.' });
  }
  const { email, password } = req.body;
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Email and password (min 8 chars) required' });
  }
  const hash = await bcrypt.hash(password, 10);
  await db.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', [email, hash]);
  res.json({ success: true });
});

module.exports = router;
