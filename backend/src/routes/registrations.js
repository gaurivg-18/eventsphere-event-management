import express from 'express';
import { query, withTransaction } from '../db/pool.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

const MAX_BIGINT = 9223372036854775807n;

// Registration status model: 'registered' (active) or 'cancelled'.
// See backend/migrations/003_event_registrations.sql.

function readEventId(rawId) {
  if (!/^[1-9]\d*$/.test(rawId) || BigInt(rawId) > MAX_BIGINT) {
    return null;
  }
  return BigInt(rawId).toString();
}

// Public shape of one registration with its event. It never includes
// participant ids, emails, password hashes or organizer account data.
function toRegistration(row) {
  return {
    id: Number(row.id),
    status: row.status,
    registeredAt: row.registered_at,
    cancelledAt: row.cancelled_at,
    event: {
      id: Number(row.event_id),
      title: row.title,
      category: row.category,
      shortDescription: row.short_description,
      date: row.starts_at,
      endDate: row.ends_at,
      venue: row.venue,
      location: row.location,
      image: row.image_path || null,
      imageLarge: row.image_path || null,
      organizer: {
        name: row.organization_name || row.organizer_account_name || 'EventSphere organizer',
        role: 'Organizer',
      },
    },
  };
}

const REGISTRATION_SELECT = `
  SELECT r.id, r.event_id, r.status, r.registered_at, r.cancelled_at,
         e.title, e.category, e.short_description, e.venue, e.location,
         e.starts_at, e.ends_at, e.image_path,
         u.name AS organizer_account_name,
         oa.organization_name
  FROM event_registrations r
  JOIN events e ON e.id = r.event_id
  JOIN users u ON u.id = e.organizer_id
  LEFT JOIN LATERAL (
    SELECT app.organization_name
    FROM organizer_applications app
    WHERE app.user_id = e.organizer_id AND app.status = 'approved'
    ORDER BY app.reviewed_at DESC NULLS LAST, app.id DESC
    LIMIT 1
  ) oa ON true
`;

// Every registration route needs a valid token. Register and cancel also
// need the participant role. The participant id always comes from req.user,
// which authenticate() loads from the database. Request bodies are ignored.
router.use(authenticate);

// POST /api/events/:id/register
// Registers the signed-in participant for a published event that has not
// started yet. A second active registration returns 409.
router.post('/:id/register', authorizeRoles('participant'), async (req, res, next) => {
  const eventId = readEventId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const eventResult = await client.query(
        `SELECT id, status, starts_at, now() AS db_now
         FROM events
         WHERE id = $1
         FOR SHARE`,
        [eventId]
      );

      if (eventResult.rows.length === 0 || eventResult.rows[0].status !== 'published') {
        return { status: 404, body: { error: 'Event not found.' } };
      }

      const eventRow = eventResult.rows[0];
      if (new Date(eventRow.starts_at).getTime() <= new Date(eventRow.db_now).getTime()) {
        return {
          status: 409,
          body: { error: 'This event has already started. Registration is closed.' },
        };
      }

      const inserted = await client.query(
        `INSERT INTO event_registrations (event_id, participant_id, status)
         VALUES ($1, $2, 'registered')
         RETURNING id`,
        [eventId, req.user.id]
      );

      const registrationResult = await client.query(
        `${REGISTRATION_SELECT}
         WHERE r.id = $1
         LIMIT 1`,
        [inserted.rows[0].id]
      );

      return {
        status: 201,
        body: { registration: toRegistration(registrationResult.rows[0]) },
      };
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    // The partial unique index stops a duplicate active registration, even
    // when two requests arrive at the same time.
    if (error?.code === '23505') {
      return res.status(409).json({ error: 'You are already registered for this event.' });
    }
    return next(error);
  }
});

// DELETE /api/events/:id/register
// Cancels the signed-in participant's own active registration. A registration
// that belongs to another participant looks the same as a missing one (404).
router.delete('/:id/register', authorizeRoles('participant'), async (req, res, next) => {
  const eventId = readEventId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const existing = await client.query(
        `SELECT r.id, e.ends_at, now() AS db_now
         FROM event_registrations r
         JOIN events e ON e.id = r.event_id
         WHERE r.event_id = $1 AND r.participant_id = $2 AND r.status = 'registered'
         FOR UPDATE OF r`,
        [eventId, req.user.id]
      );

      if (existing.rows.length === 0) {
        return { status: 404, body: { error: 'Registration not found.' } };
      }

      const row = existing.rows[0];
      if (new Date(row.ends_at).getTime() <= new Date(row.db_now).getTime()) {
        return {
          status: 409,
          body: { error: 'This event has already ended. The registration can no longer be cancelled.' },
        };
      }

      await client.query(
        `UPDATE event_registrations
         SET status = 'cancelled', cancelled_at = now()
         WHERE id = $1`,
        [row.id]
      );

      const registrationResult = await client.query(
        `${REGISTRATION_SELECT}
         WHERE r.id = $1
         LIMIT 1`,
        [row.id]
      );

      return {
        status: 200,
        body: { registration: toRegistration(registrationResult.rows[0]) },
      };
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    return next(error);
  }
});

export default router;
