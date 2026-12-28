import { useEffect, useState } from 'react';
import Brand from './Brand.jsx';
import { MenuIcon, CloseIcon } from './Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { firstName, getInitials } from '../lib/format.js';

const NAV_LINKS = [
  { label: 'Home', href: '#/', page: 'home' },
  { label: 'Explore Events', href: '#/explore', page: 'explore' },
  { label: 'Categories', href: '#categories' },
  { label: 'About', href: '#about' },
];

export default function Navbar({ currentPage, onNotice }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const closeMenu = () => setMenuOpen(false);
    window.addEventListener('hashchange', closeMenu);
    return () => window.removeEventListener('hashchange', closeMenu);
  }, []);

  function handleNavClick(event, href) {
    setMenuOpen(false);

    // If the target section hash is already active, scroll to it by hand.
    if (!href.startsWith('#/') && window.location.hash === href) {
      event.preventDefault();
      document
        .getElementById(href.slice(1))
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    onNotice('You are logged out.');
    if (
      currentPage === 'account' ||
      currentPage === 'my-bookings' ||
      currentPage === 'admin' ||
      String(currentPage).startsWith('organizer')
    ) {
      window.location.hash = '#/';
    }
  }

  const links =
    user?.role === 'organizer'
      ? [
          ...NAV_LINKS.slice(0, 2),
          { label: 'Dashboard', href: '#/organizer', page: 'organizer' },
          ...NAV_LINKS.slice(2),
        ]
      : user?.role === 'admin'
        ? [
            ...NAV_LINKS.slice(0, 2),
            { label: 'Admin Dashboard', href: '#/admin', page: 'admin' },
            ...NAV_LINKS.slice(2),
          ]
        : user?.role === 'participant'
          ? [
              ...NAV_LINKS.slice(0, 2),
              { label: 'My Bookings', href: '#/my-bookings', page: 'my-bookings' },
              ...NAV_LINKS.slice(2),
            ]
          : NAV_LINKS;

  function isActivePage(page) {
    if (!page) return false;
    if (page === currentPage) return true;
    return (
      page === 'organizer' &&
      (currentPage === 'organizer-new' || currentPage === 'organizer-edit')
    );
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />

        <button
          type="button"
          className="nav-toggle"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <CloseIcon width={22} height={22} />
          ) : (
            <MenuIcon width={22} height={22} />
          )}
        </button>

        <nav
          id="main-nav"
          className={`site-nav${menuOpen ? ' is-open' : ''}`}
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={isActivePage(link.page) ? 'is-active' : undefined}
              onClick={(event) => handleNavClick(event, link.href)}
            >
              {link.label}
            </a>
          ))}

          <div className={`nav-auth${user ? ' nav-auth--user' : ''}`}>
            {user ? (
              <>
                <a
                  className="nav-user"
                  href="#/account"
                  aria-label={`My account: ${user.name}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-avatar" aria-hidden="true">
                    {getInitials(user.name)}
                  </span>
                  <span className="nav-user-text">
                    <span className="nav-user-name">{firstName(user.name)}</span>
                    <span className="nav-user-role">{user.role}</span>
                  </span>
                </a>
                <button
                  type="button"
                  className="btn btn--small btn--outline"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <a
                  className="btn btn--small btn--outline"
                  href="#/login"
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </a>
                <a
                  className="btn btn--small btn--primary"
                  href="#/register"
                  onClick={() => setMenuOpen(false)}
                >
                  Register
                </a>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
