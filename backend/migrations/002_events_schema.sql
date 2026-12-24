-- EventSphere migration 002: events table.
-- This migration is safe to run again. It never drops tables or data.
-- It uses the set_updated_at() function created by migration 001.
-- That function is not changed here.

CREATE TABLE IF NOT EXISTS events (
  id BIGSERIAL PRIMARY KEY,
  organizer_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(32) NOT NULL,
  short_description VARCHAR(240) NOT NULL,
  description TEXT NOT NULL,
  venue VARCHAR(200) NOT NULL,
  location VARCHAR(160) NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  image_path TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT events_title_length CHECK (
    char_length(btrim(title)) BETWEEN 3 AND 160
  ),
  CONSTRAINT events_short_description_length CHECK (
    char_length(btrim(short_description)) BETWEEN 10 AND 240
  ),
  CONSTRAINT events_description_length CHECK (
    char_length(btrim(description)) BETWEEN 20 AND 5000
  ),
  CONSTRAINT events_category_check CHECK (
    category IN ('technology', 'hackathons', 'music', 'cultural', 'sports', 'workshops')
  ),
  CONSTRAINT events_status_check CHECK (
    status IN ('draft', 'published')
  ),
  CONSTRAINT events_time_order CHECK (
    ends_at > starts_at
  ),
  CONSTRAINT events_image_path_prefix CHECK (
    image_path IS NULL OR image_path LIKE '/uploads/events/%'
  )
);

CREATE INDEX IF NOT EXISTS events_organizer_idx
  ON events (organizer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS events_status_starts_idx
  ON events (status, starts_at);

CREATE INDEX IF NOT EXISTS events_category_idx
  ON events (category);

DROP TRIGGER IF EXISTS events_set_updated_at ON events;
CREATE TRIGGER events_set_updated_at
BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
