import { env } from '../config/env.js';
import { pool } from './pool.js';

const EXPECTED_TABLES = {
  schema_migrations: ['filename', 'applied_at'],
  users: ['id', 'name', 'email', 'password_hash', 'role', 'created_at', 'updated_at'],
  organizer_applications: [
    'id',
    'user_id',
    'organization_name',
    'reason',
    'status',
    'reviewed_by',
    'reviewed_at',
    'created_at',
  ],
  events: [
    'id',
    'organizer_id',
    'title',
    'category',
    'short_description',
    'description',
    'venue',
    'location',
    'starts_at',
    'ends_at',
    'image_path',
    'status',
    'created_at',
    'updated_at',
  ],
  event_registrations: [
    'id',
    'event_id',
    'participant_id',
    'status',
    'registered_at',
    'cancelled_at',
  ],
};

const EXPECTED_INDEXES = [
  'users_email_unique',
  'users_role_idx',
  'organizer_applications_one_pending_per_user',
  'organizer_applications_user_idx',
  'organizer_applications_status_idx',
  'events_organizer_idx',
  'events_status_starts_idx',
  'events_category_idx',
  'event_registrations_one_active',
  'event_registrations_participant_idx',
  'event_registrations_event_idx',
];

const EXPECTED_CONSTRAINTS = [
  'users_role_check',
  'organizer_applications_status_check',
  'organizer_applications_review_consistency',
  'events_organizer_id_fkey',
  'events_title_length',
  'events_short_description_length',
  'events_description_length',
  'events_category_check',
  'events_status_check',
  'events_time_order',
  'events_image_path_prefix',
  'event_registrations_status_check',
  'event_registrations_cancel_consistency',
  'event_registrations_event_id_fkey',
  'event_registrations_participant_id_fkey',
];

const EXPECTED_TRIGGERS = ['events_set_updated_at'];

async function main() {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is not set. Copy backend/.env.example to backend/.env first.');
  }

  const problems = [];

  const ping = await pool.query('SELECT current_database() AS database, version() AS version');
  console.log(`Connected to database "${ping.rows[0].database}" (${ping.rows[0].version.split(',')[0]}).`);

  for (const [table, columns] of Object.entries(EXPECTED_TABLES)) {
    const { rows } = await pool.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1`,
      [table]
    );
    const found = new Set(rows.map((row) => row.column_name));
    const missing = columns.filter((column) => !found.has(column));

    if (found.size === 0) {
      problems.push(`table "${table}" is missing`);
    } else if (missing.length > 0) {
      problems.push(`table "${table}" is missing columns: ${missing.join(', ')}`);
    } else {
      console.log(`PASS table ${table} (${columns.length} columns)`);
    }
  }

  const indexRows = await pool.query(
    `SELECT indexname FROM pg_indexes WHERE schemaname = 'public'`
  );
  const indexes = new Set(indexRows.rows.map((row) => row.indexname));
  for (const name of EXPECTED_INDEXES) {
    if (indexes.has(name)) {
      console.log(`PASS index ${name}`);
    } else {
      problems.push(`index "${name}" is missing`);
    }
  }

  const constraintRows = await pool.query(
    `SELECT conname FROM pg_constraint WHERE connamespace = 'public'::regnamespace`
  );
  const constraints = new Set(constraintRows.rows.map((row) => row.conname));
  for (const name of EXPECTED_CONSTRAINTS) {
    if (constraints.has(name)) {
      console.log(`PASS constraint ${name}`);
    } else {
      problems.push(`constraint "${name}" is missing`);
    }
  }

  const triggerRows = await pool.query(
    `SELECT tgname FROM pg_trigger
     WHERE NOT tgisinternal AND tgrelid = 'events'::regclass`
  );
  const triggers = new Set(triggerRows.rows.map((row) => row.tgname));
  for (const name of EXPECTED_TRIGGERS) {
    if (triggers.has(name)) {
      console.log(`PASS trigger ${name}`);
    } else {
      problems.push(`trigger "${name}" is missing`);
    }
  }

  const migrationRows = await pool.query('SELECT filename, applied_at FROM schema_migrations ORDER BY filename');
  if (migrationRows.rows.length === 0) {
    problems.push('no migrations recorded in schema_migrations');
  } else {
    for (const row of migrationRows.rows) {
      console.log(`PASS migration ${row.filename} (applied ${row.applied_at.toISOString()})`);
    }
  }

  const { rows: counts } = await pool.query(
    `SELECT
       (SELECT count(*) FROM users) AS users,
       (SELECT count(*) FROM users WHERE role = 'admin') AS admins,
       (SELECT count(*) FROM events) AS events,
       (SELECT count(*) FROM event_registrations) AS registrations`
  );
  console.log(
    `Info: ${counts[0].users} user(s), ${counts[0].admins} admin account(s), ${counts[0].events} event(s), ${counts[0].registrations} registration(s).`
  );

  if (problems.length > 0) {
    console.error('Database check FAILED:');
    for (const problem of problems) {
      console.error(` - ${problem}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log('Database check PASSED.');
}

try {
  await main();
} catch (error) {
  console.error(`[db:check] FAILED: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end().catch(() => {});
}
