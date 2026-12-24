import express from 'express';
import { query } from '../db/pool.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import {
  isPlainObject,
  normalizeText,
  validateOrganizationName,
  validateReason,
} from '../lib/validation.js';

const router = express.Router();

function toPublicApplication(row) {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    organizationName: row.organization_name,
    reason: row.reason,
    status: row.status,
    reviewedBy: row.reviewed_by === null ? null : Number(row.reviewed_by),
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  };
}

const APPLICATION_COLUMNS = `id, user_id, organization_name, reason, status,
  reviewed_by, reviewed_at, created_at`;

// POST /api/organizer/apply
// Only authenticated participants can apply. The role comes from the database.
router.post('/apply', authenticate, authorizeRoles('participant'), async (req, res, next) => {
  const body = isPlainObject(req.body) ? req.body : {};
  const organizationName = normalizeText(body.organizationName ?? body.organization_name);
  const reason = normalizeText(body.reason);

  const fields = {};
  const nameError = validateOrganizationName(organizationName);
  const reasonError = validateReason(reason);
  if (nameError) fields.organizationName = nameError;
  if (reasonError) fields.reason = reasonError;

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the form fields.', fields });
  }

  try {
    const pending = await query(
      `SELECT id FROM organizer_applications
       WHERE user_id = $1 AND status = 'pending'`,
      [req.user.id]
    );

    if (pending.rows.length > 0) {
      return res.status(409).json({
        error: 'You already have a pending organizer application.',
      });
    }

    const { rows } = await query(
      `INSERT INTO organizer_applications (user_id, organization_name, reason, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING ${APPLICATION_COLUMNS}`,
      [req.user.id, organizationName, reason]
    );

    return res.status(201).json({ application: toPublicApplication(rows[0]) });
  } catch (error) {
    if (error?.code === '23505') {
      return res.status(409).json({
        error: 'You already have a pending organizer application.',
      });
    }
    return next(error);
  }
});

// GET /api/organizer/application
// Returns the latest application of the signed-in user, or null.
router.get('/application', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT ${APPLICATION_COLUMNS} FROM organizer_applications
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 1`,
      [req.user.id]
    );

    return res.json({
      application: rows.length > 0 ? toPublicApplication(rows[0]) : null,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
