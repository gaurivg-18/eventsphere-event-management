import express from 'express';
import { query } from '../db/pool.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { toOrganizerEvent } from '../lib/events.js';
import {
  isPlainObject,
  normalizeText,
  parseEventDate,
  validateEventCategory,
  validateEventDescription,
  validateEventLocation,
  validateEventShortDescription,
  validateEventStatus,
  validateEventTitle,
  validateEventVenue,
} from '../lib/validation.js';

const router = express.Router();

const MAX_BIGINT = 9223372036854775807n;

// Every organizer event route needs a valid token and the organizer role.
// The role is read from the database by authenticate(), never from the token
// body or the request. Ownership is checked with organizer_id = req.user.id.
router.use(authenticate, authorizeRoles('organizer'));

// Only the organizer's own event columns are selected. User email, password
// hash and id are never selected, so they cannot leak into a response.
const ORGANIZER_EVENT_SELECT = `
  SELECT e.id, e.title, e.category, e.short_description, e.description,
         e.venue, e.location, e.starts_at, e.ends_at, e.image_path, e.status,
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

const TEXT_FIELDS = [
  { key: 'title', column: 'title', validate: validateEventTitle },
  { key: 'shortDescription', column: 'short_description', validate: validateEventShortDescription },
  { key: 'description', column: 'description', validate: validateEventDescription },
  { key: 'venue', column: 'venue', validate: validateEventVenue },
  { key: 'location', column: 'location', validate: validateEventLocation },
];

// Returns a safe positive integer id string, or null when the id is invalid.
function readEventId(rawId) {
  if (!/^[1-9]\d*$/.test(rawId) || BigInt(rawId) > MAX_BIGINT) {
    return null;
  }
  return BigInt(rawId).toString();
}

function readBody(req) {
  return isPlainObject(req.body) ? req.body : {};
}

function hasField(body, key) {
  return Object.prototype.hasOwnProperty.call(body, key);
}

function readDateField(raw, label) {
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { value: null, error: `${label} is required.` };
  }

  const parsed = parseEventDate(raw);
  if (parsed.error) {
    return { value: null, error: `${label} must be a valid date and time in ISO format.` };
  }
  return { value: parsed.value, error: null };
}

function toMillis(value) {
  return value instanceof Date ? value.getTime() : Date.parse(value);
}

async function loadOwnEvent(eventId, organizerId) {
  const { rows } = await query(
    `${ORGANIZER_EVENT_SELECT}
     WHERE e.id = $1 AND e.organizer_id = $2
     LIMIT 1`,
    [eventId, organizerId]
  );
  return rows.length > 0 ? rows[0] : null;
}

// GET /api/organizer/events
// Draft and published events of the signed-in organizer, newest first.
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `${ORGANIZER_EVENT_SELECT}
       WHERE e.organizer_id = $1
       ORDER BY e.created_at DESC, e.id DESC`,
      [req.user.id]
    );

    return res.json({ events: rows.map(toOrganizerEvent), count: rows.length });
  } catch (error) {
    return next(error);
  }
});

// GET /api/organizer/events/:id
router.get('/:id', async (req, res, next) => {
  const eventId = readEventId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  try {
    const row = await loadOwnEvent(eventId, req.user.id);
    if (!row) {
      return res.status(404).json({ error: 'Event not found.' });
    }
    return res.json({ event: toOrganizerEvent(row) });
  } catch (error) {
    return next(error);
  }
});

// POST /api/organizer/events
// The owner always comes from the token. organizer_id in the body is ignored.
// status defaults to draft. image_path starts as null.
router.post('/', async (req, res, next) => {
  const body = readBody(req);
  const fields = {};
  const values = {};

  for (const field of TEXT_FIELDS) {
    const value = normalizeText(body[field.key]);
    const error = field.validate(value);
    if (error) fields[field.key] = error;
    else values[field.column] = value;
  }

  const category = normalizeText(body.category).toLowerCase();
  const categoryError = validateEventCategory(category);
  if (categoryError) fields.category = categoryError;
  else values.category = category;

  const starts = readDateField(body.startsAt, 'Start date and time');
  if (starts.error) fields.startsAt = starts.error;
  else values.starts_at = starts.value;

  const ends = readDateField(body.endsAt, 'End date and time');
  if (ends.error) fields.endsAt = ends.error;
  else values.ends_at = ends.value;

  let status = 'draft';
  if (body.status !== undefined) {
    const statusText = normalizeText(body.status).toLowerCase();
    const statusError = validateEventStatus(statusText);
    if (statusError) fields.status = statusError;
    else status = statusText;
  }

  if (!fields.startsAt && !fields.endsAt && toMillis(values.ends_at) <= toMillis(values.starts_at)) {
    fields.endsAt = 'End date and time must be later than start date and time.';
  }

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the form fields.', fields });
  }

  try {
    const { rows } = await query(
      `INSERT INTO events (
         organizer_id, title, category, short_description, description,
         venue, location, starts_at, ends_at, image_path, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, $10)
       RETURNING id`,
      [
        req.user.id,
        values.title,
        values.category,
        values.short_description,
        values.description,
        values.venue,
        values.location,
        values.starts_at,
        values.ends_at,
        status,
      ]
    );

    const row = await loadOwnEvent(BigInt(rows[0].id).toString(), req.user.id);
    return res.status(201).json({ event: toOrganizerEvent(row) });
  } catch (error) {
    if (error?.code === '23514') {
      return res.status(400).json({ error: 'Please check the form fields.' });
    }
    return next(error);
  }
});

// PATCH /api/organizer/events/:id
// Partial update of an own event. Omitted fields keep their stored values.
// Ownership and image_path cannot be changed here.
router.patch('/:id', async (req, res, next) => {
  const eventId = readEventId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  const body = readBody(req);
  const fields = {};
  const updates = {};
  let supplied = 0;

  for (const field of TEXT_FIELDS) {
    if (!hasField(body, field.key)) continue;
    supplied += 1;
    const value = normalizeText(body[field.key]);
    const error = field.validate(value);
    if (error) fields[field.key] = error;
    else updates[field.column] = value;
  }

  if (hasField(body, 'category')) {
    supplied += 1;
    const category = normalizeText(body.category).toLowerCase();
    const error = validateEventCategory(category);
    if (error) fields.category = error;
    else updates.category = category;
  }

  if (hasField(body, 'startsAt')) {
    supplied += 1;
    const starts = readDateField(body.startsAt, 'Start date and time');
    if (starts.error) fields.startsAt = starts.error;
    else updates.starts_at = starts.value;
  }

  if (hasField(body, 'endsAt')) {
    supplied += 1;
    const ends = readDateField(body.endsAt, 'End date and time');
    if (ends.error) fields.endsAt = ends.error;
    else updates.ends_at = ends.value;
  }

  if (hasField(body, 'status')) {
    supplied += 1;
    const status = normalizeText(body.status).toLowerCase();
    const error = validateEventStatus(status);
    if (error) fields.status = error;
    else updates.status = status;
  }

  if (supplied === 0) {
    return res.status(400).json({ error: 'Provide at least one field to update.' });
  }

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the form fields.', fields });
  }

  try {
    const existing = await loadOwnEvent(eventId, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const nextStart = updates.starts_at ?? existing.starts_at;
    const nextEnd = updates.ends_at ?? existing.ends_at;
    if (toMillis(nextEnd) <= toMillis(nextStart)) {
      // Put the error on the supplied date field that caused the conflict.
      const dateField = hasField(body, 'startsAt') && !hasField(body, 'endsAt') ? 'startsAt' : 'endsAt';
      return res.status(400).json({
        error: 'Please check the form fields.',
        fields: {
          [dateField]: 'End date and time must be later than start date and time.',
        },
      });
    }

    const assignments = [];
    const params = [];
    for (const [column, value] of Object.entries(updates)) {
      params.push(value);
      assignments.push(`${column} = $${params.length}`);
    }

    params.push(eventId, req.user.id);
    const idPlaceholder = `$${params.length - 1}`;
    const ownerPlaceholder = `$${params.length}`;

    const { rows } = await query(
      `UPDATE events
       SET ${assignments.join(', ')}
       WHERE id = ${idPlaceholder} AND organizer_id = ${ownerPlaceholder}
       RETURNING id`,
      params
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const row = await loadOwnEvent(eventId, req.user.id);
    return res.json({ event: toOrganizerEvent(row) });
  } catch (error) {
    if (error?.code === '23514') {
      return res.status(400).json({ error: 'Please check the form fields.' });
    }
    return next(error);
  }
});

// DELETE /api/organizer/events/:id
router.delete('/:id', async (req, res, next) => {
  const eventId = readEventId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  try {
    const { rows } = await query(
      'DELETE FROM events WHERE id = $1 AND organizer_id = $2 RETURNING id',
      [eventId, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    return res.json({ success: true, id: Number(rows[0].id) });
  } catch (error) {
    return next(error);
  }
});

export default router;
