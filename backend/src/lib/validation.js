import {
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  isValidEventCategory,
  isValidEventStatus,
} from './events.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ISO date and time, optional seconds, milliseconds and timezone offset.
// A date without a time is not accepted for event start and end values.
const ISO_DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:?\d{2})?$/;

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateName(value) {
  const name = normalizeText(value);
  if (name.length < 2) return 'Name must be at least 2 characters.';
  if (name.length > 120) return 'Name must be 120 characters or fewer.';
  return null;
}

export function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return 'Email is required.';
  if (email.length > 254) return 'Email is too long.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.';
  return null;
}

export function validatePassword(value) {
  if (typeof value !== 'string' || value.length === 0) return 'Password is required.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  // bcrypt ignores bytes after 72. Reject longer input instead of cutting it.
  if (Buffer.byteLength(value, 'utf8') > 72) return 'Password must be 72 characters or fewer.';
  return null;
}

export function validateOrganizationName(value) {
  const text = normalizeText(value);
  if (text.length < 2) return 'Organization name must be at least 2 characters.';
  if (text.length > 160) return 'Organization name must be 160 characters or fewer.';
  return null;
}

export function validateReason(value) {
  const text = normalizeText(value);
  if (text.length < 10) return 'Reason must be at least 10 characters.';
  if (text.length > 2000) return 'Reason must be 2000 characters or fewer.';
  return null;
}

export function validateEventTitle(value) {
  const text = normalizeText(value);
  if (!text) return 'Title is required.';
  if (text.length < 3) return 'Title must be at least 3 characters.';
  if (text.length > 160) return 'Title must be 160 characters or fewer.';
  return null;
}

export function validateEventShortDescription(value) {
  const text = normalizeText(value);
  if (!text) return 'Short description is required.';
  if (text.length < 10) return 'Short description must be at least 10 characters.';
  if (text.length > 240) return 'Short description must be 240 characters or fewer.';
  return null;
}

export function validateEventDescription(value) {
  const text = normalizeText(value);
  if (!text) return 'Description is required.';
  if (text.length < 20) return 'Description must be at least 20 characters.';
  if (text.length > 5000) return 'Description must be 5000 characters or fewer.';
  return null;
}

export function validateEventVenue(value) {
  const text = normalizeText(value);
  if (!text) return 'Venue is required.';
  if (text.length > 200) return 'Venue must be 200 characters or fewer.';
  return null;
}

export function validateEventLocation(value) {
  const text = normalizeText(value);
  if (!text) return 'Location is required.';
  if (text.length > 160) return 'Location must be 160 characters or fewer.';
  return null;
}

export function validateEventCategory(value) {
  const text = normalizeText(value).toLowerCase();
  if (!text) return 'Category is required.';
  if (!isValidEventCategory(text)) {
    return `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`;
  }
  return null;
}

export function validateEventStatus(value) {
  const text = normalizeText(value).toLowerCase();
  if (!text) return 'Status is required.';
  if (!isValidEventStatus(text)) {
    return `Status must be one of: ${EVENT_STATUSES.join(', ')}.`;
  }
  return null;
}

// Converts an ISO date and time string to a UTC ISO string.
// Inputs without a timezone are treated as UTC. Invalid calendar dates such as
// 2026-02-31 are rejected. Returns { value, error }.
export function parseEventDate(value) {
  if (typeof value !== 'string') {
    return { value: null, error: 'Enter a valid date and time.' };
  }

  const match = ISO_DATE_TIME_PATTERN.exec(value.trim());
  if (!match) {
    return { value: null, error: 'Enter a valid date and time.' };
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fractionText, zone] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = secondText === undefined ? 0 : Number(secondText);
  const millisecond = fractionText === undefined ? 0 : Number(fractionText.padEnd(3, '0'));

  if (year < 1970 || month < 1 || month > 12 || day < 1 || day > 31) {
    return { value: null, error: 'Enter a valid date and time.' };
  }
  if (hour > 23 || minute > 59 || second > 59) {
    return { value: null, error: 'Enter a valid date and time.' };
  }

  // Reject dates that roll over, such as 31 February.
  const calendar = new Date(Date.UTC(year, month - 1, day, hour, minute, second, millisecond));
  if (
    calendar.getUTCFullYear() !== year ||
    calendar.getUTCMonth() !== month - 1 ||
    calendar.getUTCDate() !== day
  ) {
    return { value: null, error: 'Enter a valid date and time.' };
  }

  let zoneText = 'Z';
  if (zone && zone !== 'Z') {
    const sign = zone[0];
    const digits = zone.slice(1).replace(':', '');
    const zoneHours = Number(digits.slice(0, 2));
    const zoneMinutes = Number(digits.slice(2, 4));
    if (zoneHours > 23 || zoneMinutes > 59) {
      return { value: null, error: 'Enter a valid date and time.' };
    }
    zoneText = `${sign}${String(zoneHours).padStart(2, '0')}:${String(zoneMinutes).padStart(2, '0')}`;
  }

  const iso = `${yearText}-${monthText}-${dayText}T${hourText}:${minuteText}:${String(second).padStart(2, '0')}.${String(millisecond).padStart(3, '0')}${zoneText}`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { value: null, error: 'Enter a valid date and time.' };
  }

  return { value: parsed.toISOString(), error: null };
}

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
