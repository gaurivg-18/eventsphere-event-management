const dateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

const yearFormat = new Intl.DateTimeFormat('en-US', { year: 'numeric' });

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});

export function formatDate(iso) {
  return dateFormat.format(new Date(iso));
}

export function formatTime(iso) {
  return timeFormat.format(new Date(iso));
}

// Shows one date for a single-day event, or a short span for multi-day events.
export function formatDateSpan(startIso, endIso) {
  if (!endIso) {
    return formatDate(startIso);
  }

  const start = new Date(startIso);
  const end = new Date(endIso);

  if (start.toDateString() === end.toDateString()) {
    return formatDate(startIso);
  }

  if (start.getFullYear() === end.getFullYear()) {
    return `${dayFormat.format(start)} – ${dayFormat.format(end)}, ${yearFormat.format(end)}`;
  }

  return `${dayFormat.format(start)}, ${yearFormat.format(start)} – ${dayFormat.format(end)}, ${yearFormat.format(end)}`;
}

export function formatTimeSpan(startIso, endIso) {
  if (!endIso) {
    return formatTime(startIso);
  }

  return `${formatTime(startIso)} – ${formatTime(endIso)}`;
}

export function getInitials(name) {
  const letters = String(name || '')
    .split(/\s+/)
    .filter((word) => /^[A-Za-z]/.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
  return letters || '?';
}

export function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || 'User';
}
