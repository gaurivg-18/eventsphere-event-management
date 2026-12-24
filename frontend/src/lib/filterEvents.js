import { CATEGORIES } from '../data/events.js';

// Returns the events that match the search text and category filter.
// The search text is matched against title, venue, location and category name.
export function filterEvents(events, { query = '', category = 'all' } = {}) {
  const term = query.trim().toLowerCase();

  return events.filter((event) => {
    if (category && category !== 'all' && event.category !== category) {
      return false;
    }

    if (!term) {
      return true;
    }

    const categoryName =
      CATEGORIES.find((item) => item.id === event.category)?.name || '';

    return [event.title, event.venue, event.location, categoryName].some((value) =>
      String(value).toLowerCase().includes(term)
    );
  });
}
