-- EventSphere migration 001: users and organizer applications.
-- This migration is safe to run again. It never drops tables or data.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'participant',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT users_name_length CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  CONSTRAINT users_email_normalised CHECK (
    email = lower(btrim(email)) AND position('@' IN email) > 1
  ),
  CONSTRAINT users_email_unique UNIQUE (email),
  CONSTRAINT users_password_hash_present CHECK (char_length(password_hash) > 20),
  CONSTRAINT users_role_check CHECK (role IN ('participant', 'organizer', 'admin'))
);

CREATE INDEX IF NOT EXISTS users_role_idx ON users (role);

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS organizer_applications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  organization_name VARCHAR(160) NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  reviewed_by BIGINT REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT organizer_applications_organization_length CHECK (
    char_length(btrim(organization_name)) BETWEEN 2 AND 160
  ),
  CONSTRAINT organizer_applications_reason_length CHECK (
    char_length(btrim(reason)) BETWEEN 10 AND 2000
  ),
  CONSTRAINT organizer_applications_status_check CHECK (
    status IN ('pending', 'approved', 'rejected')
  ),
  CONSTRAINT organizer_applications_review_consistency CHECK (
    (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status <> 'pending' AND reviewed_at IS NOT NULL)
  )
);

-- One pending application per user. A user can apply again after a decision.
CREATE UNIQUE INDEX IF NOT EXISTS organizer_applications_one_pending_per_user
  ON organizer_applications (user_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS organizer_applications_user_idx
  ON organizer_applications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS organizer_applications_status_idx
  ON organizer_applications (status, created_at DESC);
