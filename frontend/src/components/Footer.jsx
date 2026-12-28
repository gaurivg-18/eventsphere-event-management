import Brand from './Brand.jsx';

export default function Footer({ apiStatus }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-inner">
          <div className="footer-brand">
            <Brand light />
            <p>
              Discover. Host. Celebrate. EventSphere brings people and events
              together in one place.
            </p>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="#/">Home</a>
            <a href="#/explore">Explore Events</a>
            <a href="#categories">Categories</a>
            <a href="#about">About</a>
          </nav>

          <div className="footer-status">
            <span
              className={`status-pill status-pill--${apiStatus}`}
              title="Backend connection status"
            >
              <span className="status-dot" aria-hidden="true" />
              API {apiStatus}
            </span>
            <p className="footer-fine">Backend health check: GET /api/health</p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 EventSphere. Discover events. Host events. Celebrate together.</span>
          <span>Built with React, Vite and Express.</span>
        </div>
      </div>
    </footer>
  );
}
