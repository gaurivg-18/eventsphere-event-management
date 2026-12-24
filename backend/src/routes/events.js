import express from 'express';
import { query } from '../db/pool.js';
import { EVENT_CATEGORIES, isValidEventCategory, toPublicEvent } from '../lib/events.js';

const router = express.Router();

const MAX_SEARCH_LENGTH = 100;
const MAX_BIGINT = 9223372036854775807n;

// Only public columns are selected. The organizer's email, password hash and
// user id are never selected, so they cannot leak into a response.
// The organizer name comes from the latest approved application when it exists.
const PUBLIC_EVENT_SELECT = `
  SELECT e.id, e.title, e.category, e.short_description, e.description,
         e.venue, e.location, e.starts_at, e.ends_at, e.image_path,
         e.created_at, e.updated_at,
         u.name AS organizer_account_name,
         oa.organization_name
  FROM events e
  JOIN users u ON u.id = e.organizer_id
  LEFT JOIN LATERAL (
    SELECT app.organization_name
    FROM organizer_applications app
    WHERE app.user_id = e.organizer_id AND app.status = 'approved'
    ORDER BY app.reviewed_at DESC NULLS LAST, app.id DESC
    LIMIT 1
  ) oa ON true
`;

// Makes LIKE wildcard characters plain text, so "50%" searches for "50%".
function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

// A query value is valid only when it is absent or a single string.
function readQueryText(value) {
  if (value === undefined) return { text: '', invalid: false };
  if (typeof value !== 'string') return { text: '', invalid: true };
  return { text: value.trim(), invalid: false };
}

// GET /api/events
// Published events only, sorted by start date. Optional `q` and `category`.
router.get('/', async (req, res, next) => {
  const fields = {};

  const q = readQueryText(req.query.q);
  const category = readQueryText(req.query.category);

  if (q.invalid) {
    fields.q = 'Search text must be a single value.';
  } else if (q.text.length > MAX_SEARCH_LENGTH) {
    fields.q = `Search text must be ${MAX_SEARCH_LENGTH} characters or fewer.`;
  }

  const categoryText = category.text.toLowerCase();
  if (category.invalid) {
    fields.category = 'Category must be a single value.';
  } else if (categoryText && !isValidEventCategory(categoryText)) {
    fields.category = `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`;
  }

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the query parameters.', fields });
  }

  const params = [];
  const conditions = ["e.status = 'published'"];

  if (q.text) {
    params.push(`%${escapeLike(q.text)}%`);
    const likeIndex = params.length;
    conditions.push(`(
      e.title ILIKE $${likeIndex} ESCAPE '\\'
      OR e.short_description ILIKE $${likeIndex} ESCAPE '\\'
      OR e.description ILIKE $${likeIndex} ESCAPE '\\'
      OR e.category ILIKE $${likeIndex} ESCAPE '\\'
      OR e.venue ILIKE $${likeIndex} ESCAPE '\\'
      OR e.location ILIKE $${likeIndex} ESCAPE '\\'
    )`);
  }

  if (categoryText) {
    params.push(categoryText);
    conditions.push(`e.category = $${params.length}`);
  }

  try {
    const { rows } = await query(
      `${PUBLIC_EVENT_SELECT}
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.starts_at ASC, e.id ASC`,
      params
    );

    return res.json({ events: rows.map(toPublicEvent), count: rows.length });
  } catch (error) {
    return next(error);
  }
});

// GET /api/events/:id
// Published events only. Invalid ids give 400. Unknown or unpublished ids give 404.
router.get('/:id', async (req, res, next) => {
  const rawId = req.params.id;

  if (!/^[1-9]\d*$/.test(rawId) || BigInt(rawId) > MAX_BIGINT) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  try {
    const { rows } = await query(
      `${PUBLIC_EVENT_SELECT}
       WHERE e.status = 'published' AND e.id = $1
       LIMIT 1`,
      [BigInt(rawId).toString()]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    return res.json({ event: toPublicEvent(rows[0]) });
  } catch (error) {
    return next(error);
  }
});

export default router;
