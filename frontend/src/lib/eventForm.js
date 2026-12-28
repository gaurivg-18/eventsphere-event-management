import { CATEGORIES } from '../data/events.js';

// Shared event form rules for the create and edit pages.

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const EVENT_CATEGORY_OPTIONS = CATEGORIES.map(({ id, name }) => ({ id, name }));

export const EVENT_STATUS_OPTIONS = [
  { id: 'draft', name: 'Draft' },
  { id: 'published', name: 'Published' },
];

export function emptyEventValues() {
  return {
    title: '',
    category: '',
    shortDescription: '',
    description: '',
    venue: '',
    location: '',
    startsAt: '',
    endsAt: '',
    status: 'draft',
  };
}

// Converts a stored ISO timestamp to the local value of a datetime-local input.
export function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

// Converts a datetime-local value in the browser time zone to an ISO string.
export function toIsoFromLocal(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// Builds form values from the organizer event API shape.
export function eventToFormValues(event) {
  const description = Array.isArray(event.description)
    ? event.description.join('\n\n')
    : event.description || '';

  return {
    title: event.title || '',
    category: event.category || '',
    shortDescription: event.shortDescription || '',
    description,
    venue: event.venue || '',
    location: event.location || '',
    startsAt: toDateTimeLocal(event.date),
    endsAt: toDateTimeLocal(event.endDate),
    status: event.status === 'published' ? 'published' : 'draft',
  };
}

// Returns field errors. An empty object means the form is valid.
export function validateEventForm(values) {
  const errors = {};

  const title = String(values.title || '').trim();
  if (!title) errors.title = 'Title is required.';
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters.';
  else if (title.length > 160) errors.title = 'Title must be 160 characters or fewer.';

  const category = String(values.category || '').trim();
  if (!category) errors.category = 'Category is required.';
  else if (!EVENT_CATEGORY_OPTIONS.some((option) => option.id === category)) {
    errors.category = 'Choose a category from the list.';
  }

  const status = String(values.status || '').trim();
  if (!EVENT_STATUS_OPTIONS.some((option) => option.id === status)) {
    errors.status = 'Choose Draft or Published.';
  }

  const shortDescription = String(values.shortDescription || '').trim();
  if (!shortDescription) errors.shortDescription = 'Short description is required.';
  else if (shortDescription.length < 10) {
    errors.shortDescription = 'Short description must be at least 10 characters.';
  } else if (shortDescription.length > 240) {
    errors.shortDescription = 'Short description must be 240 characters or fewer.';
  }

  const description = String(values.description || '').trim();
  if (!description) errors.description = 'Description is required.';
  else if (description.length < 20) {
    errors.description = 'Description must be at least 20 characters.';
  } else if (description.length > 5000) {
    errors.description = 'Description must be 5000 characters or fewer.';
  }

  const venue = String(values.venue || '').trim();
  if (!venue) errors.venue = 'Venue is required.';
  else if (venue.length > 200) errors.venue = 'Venue must be 200 characters or fewer.';

  const location = String(values.location || '').trim();
  if (!location) errors.location = 'Location is required.';
  else if (location.length > 160) errors.location = 'Location must be 160 characters or fewer.';

  const startIso = toIsoFromLocal(values.startsAt);
  if (!values.startsAt) errors.startsAt = 'Start date and time is required.';
  else if (!startIso) errors.startsAt = 'Enter a valid start date and time.';

  const endIso = toIsoFromLocal(values.endsAt);
  if (!values.endsAt) errors.endsAt = 'End date and time is required.';
  else if (!endIso) errors.endsAt = 'Enter a valid end date and time.';

  if (startIso && endIso && new Date(endIso).getTime() <= new Date(startIso).getTime()) {
    errors.endsAt = 'End date and time must be later than start date and time.';
  }

  return errors;
}

// Builds the body for POST /api/organizer/events and PATCH /api/organizer/events/:id.
export function buildEventPayload(values) {
  return {
    title: String(values.title || '').trim(),
    category: String(values.category || '').trim(),
    shortDescription: String(values.shortDescription || '').trim(),
    description: String(values.description || '').trim(),
    venue: String(values.venue || '').trim(),
    location: String(values.location || '').trim(),
    startsAt: toIsoFromLocal(values.startsAt),
    endsAt: toIsoFromLocal(values.endsAt),
    status: values.status || 'draft',
  };
}

function matchesAscii(bytes, offset, text) {
  if (bytes.length < offset + text.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

// Reads the main file signature. The server repeats these checks on its side.
function detectImageMime(bytes) {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  if (bytes.length >= 12 && matchesAscii(bytes, 0, 'RIFF') && matchesAscii(bytes, 8, 'WEBP')) {
    return 'image/webp';
  }

  return '';
}

// Checks the file type, the size limit and the file signature.
// Returns { ok: true, mime } or { ok: false, error }.
export async function validateImageFile(file) {
  if (!file) {
    return { ok: false, error: 'Choose an image file.' };
  }

  if (file.size === 0) {
    return { ok: false, error: 'Image file is empty.' };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'Image file must be 2 MB or smaller.' };
  }

  const declaredType = typeof file.type === 'string' ? file.type.toLowerCase() : '';
  if (declaredType && !ALLOWED_IMAGE_TYPES.includes(declaredType)) {
    return { ok: false, error: 'Choose a JPEG, PNG or WebP image.' };
  }

  let bytes;
  try {
    bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  } catch {
    return { ok: false, error: 'Could not read the image file. Choose it again.' };
  }

  const detectedType = detectImageMime(bytes);
  if (!detectedType) {
    return { ok: false, error: 'Choose a valid JPEG, PNG or WebP image.' };
  }

  if (declaredType && declaredType !== detectedType) {
    return { ok: false, error: 'The image content does not match its file type.' };
  }

  return { ok: true, mime: detectedType };
}
