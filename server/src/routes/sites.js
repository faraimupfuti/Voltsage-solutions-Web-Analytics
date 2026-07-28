const express = require('express');
const { nanoid } = require('nanoid');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/sites - list all properties
router.get('/', async (req, res) => {
  const { rows } = await db.query('SELECT id, name, domain, site_key, created_at FROM sites ORDER BY created_at ASC');
  res.json(rows);
});

// POST /api/sites - add a new property (one per site you want to track)
router.post('/', async (req, res) => {
  const { name, domain } = req.body;
  if (!name || !domain) return res.status(400).json({ error: 'name and domain required' });

  const siteKey = nanoid(12);
  const { rows } = await db.query(
    'INSERT INTO sites (name, domain, site_key) VALUES ($1, $2, $3) RETURNING id, name, domain, site_key, created_at',
    [name, domain, siteKey]
  );
  res.status(201).json(rows[0]);
});

// DELETE /api/sites/:id
router.delete('/:id', async (req, res) => {
  await db.query('DELETE FROM sites WHERE id = $1', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
