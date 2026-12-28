import express from 'express';
import { query } from '../db/pool.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Only the signed-in participant's own registrations. The participant id comes
// from the token, never from the URL or the request body.
router.use(authenticate, authorizeRoles('participant'));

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

function toBooking(row) {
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

// GET /api/users/me/registrations
// Newest registrations first. Includes cancelled registrations, marked with
// status "cancelled", so the booking history stays visible to its owner.
router.get('/me/registrations', async (req, res, next) => {
  try {
    const { rows } = await query(
      `${REGISTRATION_SELECT}
       WHERE r.participant_id = $1
       ORDER BY r.registered_at DESC, r.id DESC`,
      [req.user.id]
    );

    return res.json({ registrations: rows.map(toBooking), count: rows.length });
  } catch (error) {
    return next(error);
  }
});

export default router;
