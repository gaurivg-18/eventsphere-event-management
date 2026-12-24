// Shared helpers for public and organizer event data.

// These ids match the category ids used by the frontend.
export const EVENT_CATEGORIES = [
  'technology',
  'hackathons',
  'music',
  'cultural',
  'sports',
  'workshops',
];

export const EVENT_STATUSES = ['draft', 'published'];

export function isValidEventCategory(value) {
  return EVENT_CATEGORIES.includes(value);
}

export function isValidEventStatus(value) {
  return EVENT_STATUSES.includes(value);
}

// Splits a stored description into paragraphs. Blank lines separate paragraphs.
function splitParagraphs(text) {
  return String(text || '')
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

// Public shape of an event. It matches the fields the frontend uses, and it
// never includes private organizer data such as email or user ids.
export function toPublicEvent(row) {
  const imageUrl = row.image_path || null;

  return {
    id: Number(row.id),
    title: row.title,
    category: row.category,
    shortDescription: row.short_description,
    description: splitParagraphs(row.description),
    date: row.starts_at,
    endDate: row.ends_at,
    venue: row.venue,
    location: row.location,
    image: imageUrl,
    imageLarge: imageUrl,
    organizer: {
      name: row.organization_name || row.organizer_account_name || 'EventSphere organizer',
      role: 'Organizer',
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Organizer shape: the public fields plus the draft/published status.
// It never includes organizer_id, email or password data.
export function toOrganizerEvent(row) {
  return {
    ...toPublicEvent(row),
    status: row.status,
  };
}
