-- EventSphere migration 003: participant event registrations.
-- This migration is safe to run again. It never drops tables or data.
--
-- Status model:
--   registered  An active registration. cancelled_at is NULL.
--   cancelled   A cancelled registration. cancelled_at is set. The row is kept
--               so the participant can see the history of the booking.
-- A participant can have only one active registration per event. The partial
-- unique index below enforces this rule in the database.

CREATE TABLE IF NOT EXISTS event_registrations (
  id BIGSERIAL PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  participant_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'registered',
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ,
  CONSTRAINT event_registrations_status_check CHECK (
    status IN ('registered', 'cancelled')
  ),
  CONSTRAINT event_registrations_cancel_consistency CHECK (
    (status = 'registered' AND cancelled_at IS NULL)
    OR (status = 'cancelled' AND cancelled_at IS NOT NULL)
  )
);

-- One active registration per participant per event.
CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_one_active
  ON event_registrations (event_id, participant_id)
  WHERE status = 'registered';

CREATE INDEX IF NOT EXISTS event_registrations_participant_idx
  ON event_registrations (participant_id, registered_at DESC);

CREATE INDEX IF NOT EXISTS event_registrations_event_idx
  ON event_registrations (event_id);
