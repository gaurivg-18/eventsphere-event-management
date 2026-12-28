const ADMIN_LINKS = [
  { key: 'overview', label: 'Overview', href: '#/admin' },
  { key: 'applications', label: 'Applications', href: '#/admin/applications' },
  { key: 'users', label: 'Users', href: '#/admin/users' },
  { key: 'events', label: 'Events', href: '#/admin/events' },
];

// Shared navigation between the admin sections. `active` is one of the
// section keys above. The application detail page marks Applications active.
export default function AdminNav({ active }) {
  return (
    <nav className="admin-nav" aria-label="Admin sections">
      {ADMIN_LINKS.map((link) => (
        <a
          key={link.key}
          href={link.href}
          className={`admin-nav-link${active === link.key ? ' is-active' : ''}`}
          aria-current={active === link.key ? 'page' : undefined}
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}
