const SECTION_IDS = ['categories', 'about'];
const DEFAULT_NEXT = '/account';

// Only allow same-app paths as the post-login target.
function sanitizeNext(value) {
  if (typeof value !== 'string') return DEFAULT_NEXT;
  if (!/^\/(?!\/)[A-Za-z0-9\-_/?=&%.]*$/.test(value)) return DEFAULT_NEXT;
  if (value.startsWith('/login') || value.startsWith('/register')) return DEFAULT_NEXT;
  return value;
}

// Turns the URL hash into a small route object.
// Supported hashes:
//   #/                        home
//   #/explore?q=&category=    explore with optional search and category
//   #/events/:id              event detail
//   #/login?next=/account     login
//   #/register                registration
//   #/account                 signed-in account (protected)
//   #/my-bookings             participant registrations (protected)
//   #/organizer               organizer dashboard (organizer role only)
//   #/organizer/events/new    create event page (organizer role only)
//   #/organizer/events/:id/edit  edit event page (organizer role only)
//   #/admin                   admin dashboard overview (admin role only)
//   #/admin/applications      admin organizer applications
//   #/admin/applications/:id  admin application details
//   #/admin/users             admin user management
//   #/admin/events            admin event management
//   #categories, #about       home page scrolled to a section
export function parseHash(hash) {
  const clean = String(hash || '').replace(/^#/, '');

  if (clean.startsWith('/')) {
    const [path, queryString = ''] = clean.split('?');
    const params = new URLSearchParams(queryString);
    const parts = path.split('/').filter(Boolean);

    if (parts[0] === 'explore') {
      return {
        page: 'explore',
        query: params.get('q') || '',
        category: params.get('category') || 'all',
        eventId: null,
        scrollTo: null,
      };
    }

    if (parts[0] === 'events' && parts[1]) {
      return {
        page: 'event',
        query: '',
        category: 'all',
        eventId: decodeURIComponent(parts[1]),
        scrollTo: null,
      };
    }

    if (parts[0] === 'login') {
      return {
        page: 'login',
        query: '',
        category: 'all',
        eventId: null,
        scrollTo: null,
        next: sanitizeNext(params.get('next')),
      };
    }

    if (parts[0] === 'register') {
      return {
        page: 'register',
        query: '',
        category: 'all',
        eventId: null,
        scrollTo: null,
        next: sanitizeNext(params.get('next')),
      };
    }

    if (parts[0] === 'account') {
      return {
        page: 'account',
        query: '',
        category: 'all',
        eventId: null,
        scrollTo: null,
      };
    }

    if (parts[0] === 'my-bookings' && parts.length === 1) {
      return {
        page: 'my-bookings',
        query: '',
        category: 'all',
        eventId: null,
        scrollTo: null,
      };
    }

    if (parts[0] === 'admin') {
      const adminRoute = (section, applicationId = null) => ({
        page: 'admin',
        query: '',
        category: 'all',
        eventId: null,
        scrollTo: null,
        section,
        applicationId,
      });

      if (parts.length === 1) return adminRoute('overview');
      if (parts[1] === 'applications' && parts.length === 2) return adminRoute('applications');
      if (parts[1] === 'applications' && parts[2] && parts.length === 3) {
        return adminRoute('application', decodeURIComponent(parts[2]));
      }
      if (parts[1] === 'users' && parts.length === 2) return adminRoute('users');
      if (parts[1] === 'events' && parts.length === 2) return adminRoute('events');
      return adminRoute('overview');
    }

    if (parts[0] === 'organizer') {
      if (parts.length === 1) {
        return { page: 'organizer', query: '', category: 'all', eventId: null, scrollTo: null };
      }

      if (parts[1] === 'events' && parts[2] === 'new' && parts.length === 3) {
        return {
          page: 'organizer-new',
          query: '',
          category: 'all',
          eventId: null,
          scrollTo: null,
        };
      }

      if (parts[1] === 'events' && parts[2] && parts[3] === 'edit' && parts.length === 4) {
        return {
          page: 'organizer-edit',
          query: '',
          category: 'all',
          eventId: decodeURIComponent(parts[2]),
          scrollTo: null,
        };
      }

      return { page: 'home', query: '', category: 'all', eventId: null, scrollTo: null };
    }

    return { page: 'home', query: '', category: 'all', eventId: null, scrollTo: null };
  }

  if (SECTION_IDS.includes(clean)) {
    return { page: 'home', query: '', category: 'all', eventId: null, scrollTo: clean };
  }

  return { page: 'home', query: '', category: 'all', eventId: null, scrollTo: null };
}
