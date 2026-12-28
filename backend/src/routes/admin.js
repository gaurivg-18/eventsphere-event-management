import express from 'express';
import { query, withTransaction } from '../db/pool.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { EVENT_CATEGORIES, EVENT_STATUSES, isValidEventCategory, isValidEventStatus } from '../lib/events.js';
import { removeUploadedImage } from '../lib/uploads.js';
import { isPlainObject, normalizeText } from '../lib/validation.js';

const router = express.Router();

const USER_ROLES = ['participant', 'organizer', 'admin'];
const APPLICATION_STATUSES = ['pending', 'approved', 'rejected'];
const MAX_BIGINT = 9223372036854775807n;
const MAX_SEARCH_LENGTH = 100;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// Every admin route needs a valid token and the admin role. The role is read
// from the database by authenticate(), never from the request body or token.
router.use(authenticate, authorizeRoles('admin'));

function readId(rawId) {
  if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId) || BigInt(rawId) > MAX_BIGINT) {
    return null;
  }
  return BigInt(rawId).toString();
}

function readBody(req) {
  return isPlainObject(req.body) ? req.body : {};
}

// A query value is valid only when it is absent or a single string.
function readQueryText(value) {
  if (value === undefined) return { text: '', invalid: false };
  if (typeof value !== 'string') return { text: '', invalid: true };
  return { text: value.trim(), invalid: false };
}

function readPagination(rawPage, rawLimit) {
  const fields = {};
  let page = 1;
  let limit = DEFAULT_LIMIT;

  if (rawPage !== undefined) {
    if (typeof rawPage !== 'string' || !/^[1-9]\d*$/.test(rawPage) || Number(rawPage) > 1000000) {
      fields.page = 'Page must be a positive whole number.';
    } else {
      page = Number(rawPage);
    }
  }

  if (rawLimit !== undefined) {
    if (typeof rawLimit !== 'string' || !/^[1-9]\d*$/.test(rawLimit) || Number(rawLimit) > MAX_LIMIT) {
      fields.limit = `Limit must be a whole number from 1 to ${MAX_LIMIT}.`;
    } else {
      limit = Number(rawLimit);
    }
  }

  return { page, limit, fields, offset: (page - 1) * limit };
}

// Makes LIKE wildcard characters plain text.
function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

async function removeFileQuietly(publicPath) {
  try {
    await removeUploadedImage(publicPath);
  } catch (error) {
    console.error(
      '[EventSphere API] Could not remove uploaded image:',
      error?.code || error?.message || 'unknown error'
    );
  }
}

/* ---------- Shapes ---------- */

// Admin user shape. Never includes password_hash or any token data.
function toAdminUser(row) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? null,
  };
}

const APPLICATION_SELECT = `
  SELECT a.id, a.user_id, a.organization_name, a.reason, a.status,
         a.reviewed_by, a.reviewed_at, a.created_at,
         u.name AS applicant_name, u.email AS applicant_email, u.role AS applicant_role,
         r.name AS reviewer_name
  FROM organizer_applications a
  JOIN users u ON u.id = a.user_id
  LEFT JOIN users r ON r.id = a.reviewed_by
`;

function toAdminApplication(row) {
  return {
    id: Number(row.id),
    organizationName: row.organization_name,
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
    applicant: {
      id: Number(row.user_id),
      name: row.applicant_name,
      email: row.applicant_email,
      role: row.applicant_role,
    },
    reviewer: row.reviewed_by === null ? null : { id: Number(row.reviewed_by), name: row.reviewer_name },
  };
}

const ADMIN_EVENT_SELECT = `
  SELECT e.id, e.organizer_id, e.title, e.category, e.short_description,
         e.description, e.venue, e.location, e.starts_at, e.ends_at,
         e.image_path, e.status, e.created_at, e.updated_at,
         u.name AS organizer_name, u.email AS organizer_email,
         oa.organization_name,
         (SELECT count(*) FROM event_registrations r
          WHERE r.event_id = e.id AND r.status = 'registered')::int AS active_registrations,
         (SELECT count(*) FROM event_registrations r
          WHERE r.event_id = e.id)::int AS total_registrations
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

function toAdminEvent(row, { detail = false } = {}) {
  const event = {
    id: Number(row.id),
    title: row.title,
    category: row.category,
    shortDescription: row.short_description,
    venue: row.venue,
    location: row.location,
    date: row.starts_at,
    endDate: row.ends_at,
    image: row.image_path || null,
    imageLarge: row.image_path || null,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    activeRegistrations: row.active_registrations,
    totalRegistrations: row.total_registrations,
    organizer: {
      id: Number(row.organizer_id),
      name: row.organizer_name,
      email: row.organizer_email,
      organizationName: row.organization_name || null,
    },
  };

  if (detail) {
    event.description = row.description;
  }

  return event;
}

async function loadAdminApplication(applicationId, client = null) {
  const run = client ? (text, params) => client.query(text, params) : query;
  const { rows } = await run(
    `${APPLICATION_SELECT} WHERE a.id = $1 LIMIT 1`,
    [applicationId]
  );
  return rows.length > 0 ? rows[0] : null;
}

async function loadAdminEvent(eventId, client = null) {
  const run = client ? (text, params) => client.query(text, params) : query;
  const { rows } = await run(
    `${ADMIN_EVENT_SELECT} WHERE e.id = $1 LIMIT 1`,
    [eventId]
  );
  return rows.length > 0 ? rows[0] : null;
}

/* ---------- Overview ---------- */

// GET /api/admin/overview
// Real counts from PostgreSQL and the newest records of each kind.
router.get('/overview', async (req, res, next) => {
  try {
    const statsResult = await query(
      `SELECT
         (SELECT count(*) FROM users)::int AS total_users,
         (SELECT count(*) FROM users WHERE role = 'participant')::int AS participants,
         (SELECT count(*) FROM users WHERE role = 'organizer')::int AS organizers,
         (SELECT count(*) FROM users WHERE role = 'admin')::int AS admins,
         (SELECT count(*) FROM organizer_applications WHERE status = 'pending')::int AS pending_applications,
         (SELECT count(*) FROM events WHERE status = 'published')::int AS published_events,
         (SELECT count(*) FROM events WHERE status = 'draft')::int AS draft_events,
         (SELECT count(*) FROM event_registrations)::int AS registrations,
         (SELECT count(*) FROM event_registrations WHERE status = 'registered')::int AS active_registrations`
    );

    const [usersResult, applicationsResult, eventsResult, registrationsResult] = await Promise.all([
      query(
        `SELECT id, name, email, role, created_at, updated_at
         FROM users
         ORDER BY created_at DESC, id DESC
         LIMIT 5`
      ),
      query(
        `${APPLICATION_SELECT}
         ORDER BY (a.status = 'pending') DESC, a.created_at DESC, a.id DESC
         LIMIT 5`
      ),
      query(
        `${ADMIN_EVENT_SELECT}
         ORDER BY e.created_at DESC, e.id DESC
         LIMIT 5`
      ),
      query(
        `SELECT r.id, r.status, r.registered_at,
                u.name AS participant_name, e.title AS event_title, e.id AS event_id
         FROM event_registrations r
         JOIN users u ON u.id = r.participant_id
         JOIN events e ON e.id = r.event_id
         ORDER BY r.registered_at DESC, r.id DESC
         LIMIT 5`
      ),
    ]);

    const stats = {
      totalUsers: statsResult.rows[0].total_users,
      participants: statsResult.rows[0].participants,
      organizers: statsResult.rows[0].organizers,
      admins: statsResult.rows[0].admins,
      pendingApplications: statsResult.rows[0].pending_applications,
      publishedEvents: statsResult.rows[0].published_events,
      draftEvents: statsResult.rows[0].draft_events,
      registrations: statsResult.rows[0].registrations,
      activeRegistrations: statsResult.rows[0].active_registrations,
    };

    const recent = {
      users: usersResult.rows.map(toAdminUser),
      applications: applicationsResult.rows.map(toAdminApplication),
      events: eventsResult.rows.map((row) => toAdminEvent(row)),
      registrations: registrationsResult.rows.map((row) => ({
        id: Number(row.id),
        status: row.status,
        registeredAt: row.registered_at,
        participantName: row.participant_name,
        eventId: Number(row.event_id),
        eventTitle: row.event_title,
      })),
    };

    return res.json({ stats, recent });
  } catch (error) {
    return next(error);
  }
});

/* ---------- Organizer applications ---------- */

// GET /api/admin/applications?status=pending|approved|rejected|all
router.get('/applications', async (req, res, next) => {
  const statusQuery = readQueryText(req.query.status);
  const status = statusQuery.text.toLowerCase() || 'all';
  const fields = {};

  if (statusQuery.invalid) {
    fields.status = 'Status must be a single value.';
  } else if (status !== 'all' && !APPLICATION_STATUSES.includes(status)) {
    fields.status = `Status must be one of: all, ${APPLICATION_STATUSES.join(', ')}.`;
  }

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the query parameters.', fields });
  }

  const params = [];
  let where = '';
  if (status !== 'all') {
    params.push(status);
    where = `WHERE a.status = $${params.length}`;
  }

  try {
    const { rows } = await query(
      `${APPLICATION_SELECT}
       ${where}
       ORDER BY (a.status = 'pending') DESC, a.created_at DESC, a.id DESC`,
      params
    );

    const countsResult = await query(
      `SELECT status, count(*)::int AS count
       FROM organizer_applications
       GROUP BY status`
    );
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const row of countsResult.rows) {
      if (Object.prototype.hasOwnProperty.call(counts, row.status)) {
        counts[row.status] = row.count;
      }
    }

    return res.json({
      applications: rows.map(toAdminApplication),
      count: rows.length,
      counts,
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/admin/applications/:id
router.get('/applications/:id', async (req, res, next) => {
  const applicationId = readId(req.params.id);
  if (!applicationId) {
    return res.status(400).json({ error: 'Application ID must be a positive whole number.' });
  }

  try {
    const row = await loadAdminApplication(applicationId);
    if (!row) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    return res.json({ application: toAdminApplication(row) });
  } catch (error) {
    return next(error);
  }
});

// Locks the application row, checks that it is still pending, then updates the
// review in one transaction. The row lock stops two admins from reviewing the
// same application at the same time.
async function reviewApplication(applicationId, adminId, decision) {
  return withTransaction(async (client) => {
    const existing = await client.query(
      `SELECT id, user_id, status
       FROM organizer_applications
       WHERE id = $1
       FOR UPDATE`,
      [applicationId]
    );

    if (existing.rows.length === 0) {
      return { status: 404, body: { error: 'Application not found.' } };
    }

    if (existing.rows[0].status !== 'pending') {
      return {
        status: 409,
        body: { error: 'This application has already been reviewed.' },
      };
    }

    await client.query(
      `UPDATE organizer_applications
       SET status = $1, reviewed_by = $2, reviewed_at = now()
       WHERE id = $3`,
      [decision, adminId, applicationId]
    );

    if (decision === 'approved') {
      // Only a participant becomes an organizer. Admin and organizer roles
      // are never changed by an application review.
      await client.query(
        `UPDATE users SET role = 'organizer'
         WHERE id = $1 AND role = 'participant'`,
        [existing.rows[0].user_id]
      );
    }

    const row = await loadAdminApplication(applicationId, client);
    return { status: 200, body: { application: toAdminApplication(row) } };
  });
}

// POST /api/admin/applications/:id/approve
router.post('/applications/:id/approve', async (req, res, next) => {
  const applicationId = readId(req.params.id);
  if (!applicationId) {
    return res.status(400).json({ error: 'Application ID must be a positive whole number.' });
  }

  try {
    const result = await reviewApplication(applicationId, req.user.id, 'approved');
    return res.status(result.status).json(result.body);
  } catch (error) {
    return next(error);
  }
});

// POST /api/admin/applications/:id/reject
router.post('/applications/:id/reject', async (req, res, next) => {
  const applicationId = readId(req.params.id);
  if (!applicationId) {
    return res.status(400).json({ error: 'Application ID must be a positive whole number.' });
  }

  try {
    const result = await reviewApplication(applicationId, req.user.id, 'rejected');
    return res.status(result.status).json(result.body);
  } catch (error) {
    return next(error);
  }
});

/* ---------- Users ---------- */

// GET /api/admin/users?q=&role=&page=&limit=
// Paginated list. Search uses name or email. Password hashes are never selected.
router.get('/users', async (req, res, next) => {
  const fields = {};
  const q = readQueryText(req.query.q);
  const roleQuery = readQueryText(req.query.role);
  const role = roleQuery.text.toLowerCase();
  const pagination = readPagination(req.query.page, req.query.limit);
  Object.assign(fields, pagination.fields);

  if (q.invalid) {
    fields.q = 'Search text must be a single value.';
  } else if (q.text.length > MAX_SEARCH_LENGTH) {
    fields.q = `Search text must be ${MAX_SEARCH_LENGTH} characters or fewer.`;
  }

  if (roleQuery.invalid) {
    fields.role = 'Role must be a single value.';
  } else if (role && !USER_ROLES.includes(role)) {
    fields.role = `Role must be one of: ${USER_ROLES.join(', ')}.`;
  }

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the query parameters.', fields });
  }

  const params = [];
  const conditions = [];

  if (q.text) {
    params.push(`%${escapeLike(q.text)}%`);
    const idx = params.length;
    conditions.push(`(name ILIKE $${idx} ESCAPE '\\' OR email ILIKE $${idx} ESCAPE '\\')`);
  }

  if (role) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const countResult = await query(`SELECT count(*)::int AS total FROM users ${where}`, params);
    const total = countResult.rows[0].total;
    const totalPages = Math.max(1, Math.ceil(total / pagination.limit));

    const listParams = [...params, pagination.limit, pagination.offset];
    const { rows } = await query(
      `SELECT id, name, email, role, created_at, updated_at
       FROM users
       ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return res.json({
      users: rows.map(toAdminUser),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages,
    });
  } catch (error) {
    return next(error);
  }
});

// PATCH /api/admin/users/:id/role
// Body: { role: 'participant' | 'organizer' | 'admin' }.
// Admins cannot change their own role. The last admin cannot be demoted.
router.patch('/users/:id/role', async (req, res, next) => {
  const userId = readId(req.params.id);
  if (!userId) {
    return res.status(400).json({ error: 'User ID must be a positive whole number.' });
  }

  const body = readBody(req);
  const role = normalizeText(body.role).toLowerCase();
  if (!USER_ROLES.includes(role)) {
    return res.status(400).json({
      error: 'Please check the form fields.',
      fields: { role: `Role must be one of: ${USER_ROLES.join(', ')}.` },
    });
  }

  try {
    const result = await withTransaction(async (client) => {
      const existing = await client.query(
        'SELECT id, role FROM users WHERE id = $1 FOR UPDATE',
        [userId]
      );

      if (existing.rows.length === 0) {
        return { status: 404, body: { error: 'User not found.' } };
      }

      if (Number(existing.rows[0].id) === req.user.id) {
        return {
          status: 403,
          body: { error: 'You cannot change your own role.' },
        };
      }

      if (existing.rows[0].role === role) {
        const { rows } = await client.query(
          `SELECT id, name, email, role, created_at, updated_at
           FROM users WHERE id = $1`,
          [userId]
        );
        return { status: 200, body: { user: toAdminUser(rows[0]) } };
      }

      if (existing.rows[0].role === 'admin') {
        // Lock all admin rows so two demotions cannot remove the last admin.
        const admins = await client.query(
          "SELECT id FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE"
        );
        if (admins.rows.length <= 1) {
          return {
            status: 409,
            body: { error: 'You cannot remove or demote the last admin account.' },
          };
        }
      }

      const { rows } = await client.query(
        `UPDATE users SET role = $1
         WHERE id = $2
         RETURNING id, name, email, role, created_at, updated_at`,
        [role, userId]
      );

      return { status: 200, body: { user: toAdminUser(rows[0]) } };
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    return next(error);
  }
});

/* ---------- Events ---------- */

// GET /api/admin/events?q=&category=&status=&organizer=&page=&limit=
// All events, draft and published. Filters: title search, category, status,
// and organizer (account name, email or organization name).
router.get('/events', async (req, res, next) => {
  const fields = {};
  const q = readQueryText(req.query.q);
  const categoryQuery = readQueryText(req.query.category);
  const statusQuery = readQueryText(req.query.status);
  const organizer = readQueryText(req.query.organizer);
  const pagination = readPagination(req.query.page, req.query.limit);
  Object.assign(fields, pagination.fields);

  const category = categoryQuery.text.toLowerCase();
  const status = statusQuery.text.toLowerCase();

  if (q.invalid) fields.q = 'Search text must be a single value.';
  else if (q.text.length > MAX_SEARCH_LENGTH) {
    fields.q = `Search text must be ${MAX_SEARCH_LENGTH} characters or fewer.`;
  }

  if (categoryQuery.invalid) fields.category = 'Category must be a single value.';
  else if (category && !isValidEventCategory(category)) {
    fields.category = `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`;
  }

  if (statusQuery.invalid) fields.status = 'Status must be a single value.';
  else if (status && !isValidEventStatus(status)) {
    fields.status = `Status must be one of: ${EVENT_STATUSES.join(', ')}.`;
  }

  if (organizer.invalid) fields.organizer = 'Organizer must be a single value.';
  else if (organizer.text.length > MAX_SEARCH_LENGTH) {
    fields.organizer = `Organizer must be ${MAX_SEARCH_LENGTH} characters or fewer.`;
  }

  if (Object.keys(fields).length > 0) {
    return res.status(400).json({ error: 'Please check the query parameters.', fields });
  }

  const params = [];
  const conditions = [];

  if (q.text) {
    params.push(`%${escapeLike(q.text)}%`);
    conditions.push(`e.title ILIKE $${params.length} ESCAPE '\\'`);
  }

  if (category) {
    params.push(category);
    conditions.push(`e.category = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`e.status = $${params.length}`);
  }

  if (organizer.text) {
    params.push(`%${escapeLike(organizer.text)}%`);
    const idx = params.length;
    conditions.push(`(
      u.name ILIKE $${idx} ESCAPE '\\'
      OR u.email ILIKE $${idx} ESCAPE '\\'
      OR oa.organization_name ILIKE $${idx} ESCAPE '\\'
    )`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const countResult = await query(
      `SELECT count(*)::int AS total
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       LEFT JOIN LATERAL (
         SELECT app.organization_name
         FROM organizer_applications app
         WHERE app.user_id = e.organizer_id AND app.status = 'approved'
         ORDER BY app.reviewed_at DESC NULLS LAST, app.id DESC
         LIMIT 1
       ) oa ON true
       ${where}`,
      params
    );
    const total = countResult.rows[0].total;
    const totalPages = Math.max(1, Math.ceil(total / pagination.limit));

    const listParams = [...params, pagination.limit, pagination.offset];
    const { rows } = await query(
      `${ADMIN_EVENT_SELECT}
       ${where}
       ORDER BY e.created_at DESC, e.id DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return res.json({
      events: rows.map((row) => toAdminEvent(row)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages,
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/admin/events/:id
router.get('/events/:id', async (req, res, next) => {
  const eventId = readId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  try {
    const row = await loadAdminEvent(eventId);
    if (!row) {
      return res.status(404).json({ error: 'Event not found.' });
    }
    return res.json({ event: toAdminEvent(row, { detail: true }) });
  } catch (error) {
    return next(error);
  }
});

// PATCH /api/admin/events/:id/status
// Body: { status: 'draft' | 'published' }. Registrations are not changed.
router.patch('/events/:id/status', async (req, res, next) => {
  const eventId = readId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  const body = readBody(req);
  const newStatus = normalizeText(body.status).toLowerCase();
  if (!isValidEventStatus(newStatus)) {
    return res.status(400).json({
      error: 'Please check the form fields.',
      fields: { status: `Status must be one of: ${EVENT_STATUSES.join(', ')}.` },
    });
  }

  try {
    const result = await withTransaction(async (client) => {
      const existing = await client.query(
        'SELECT id, status FROM events WHERE id = $1 FOR UPDATE',
        [eventId]
      );

      if (existing.rows.length === 0) {
        return { status: 404, body: { error: 'Event not found.' } };
      }

      if (existing.rows[0].status === newStatus) {
        return {
          status: 409,
          body: {
            error: `This event is already ${newStatus === 'published' ? 'published' : 'a draft'}.`,
          },
        };
      }

      await client.query('UPDATE events SET status = $1 WHERE id = $2', [newStatus, eventId]);
      const row = await loadAdminEvent(eventId, client);
      return { status: 200, body: { event: toAdminEvent(row, { detail: true }) } };
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    if (error?.code === '23514') {
      return res.status(400).json({ error: 'Please check the form fields.' });
    }
    return next(error);
  }
});

// DELETE /api/admin/events/:id
// Safe to delete: event_registrations.event_id uses ON DELETE CASCADE, so the
// event and its registrations are removed together in the database.
// The uploaded image is removed only after the database delete succeeds.
router.delete('/events/:id', async (req, res, next) => {
  const eventId = readId(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: 'Event ID must be a positive whole number.' });
  }

  try {
    const { rows } = await query(
      'DELETE FROM events WHERE id = $1 RETURNING id, image_path',
      [eventId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    if (rows[0].image_path) {
      await removeFileQuietly(rows[0].image_path);
    }

    return res.json({ success: true, id: Number(rows[0].id) });
  } catch (error) {
    return next(error);
  }
});

export default router;
