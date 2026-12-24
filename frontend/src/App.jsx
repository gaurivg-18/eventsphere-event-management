import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Toast from './components/Toast.jsx';
import Home from './pages/Home.jsx';
import Explore from './pages/Explore.jsx';
import EventDetail from './pages/EventDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Account from './pages/Account.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { EVENTS } from './data/events.js';
import { parseHash } from './lib/router.js';
import { checkApiHealth } from './lib/api.js';

export default function App() {
  const auth = useAuth();
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  const [apiStatus, setApiStatus] = useState('checking');
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  // Keep the backend health check from Stage 1.
  useEffect(() => {
    let active = true;

    checkApiHealth()
      .then(() => {
        if (active) setApiStatus('online');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (route.scrollTo) {
      const targetId = route.scrollTo;
      const timer = window.setTimeout(() => {
        document
          .getElementById(targetId)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [route]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3600);
  }, []);

  // Protected route handling: guests go to login, signed-in users skip auth pages.
  useEffect(() => {
    if (auth.status !== 'ready') return;

    if (route.page === 'account' && !auth.user) {
      window.location.replace('#/login?next=%2Faccount');
    } else if ((route.page === 'login' || route.page === 'register') && auth.user) {
      window.location.replace('#/account');
    }
  }, [route.page, auth.status, auth.user]);

  const selectedEvent = useMemo(
    () => (route.page === 'event' ? EVENTS.find((item) => item.id === route.eventId) || null : null),
    [route]
  );

  let content;

  if (route.page === 'explore') {
    content = (
      <Explore
        key={`${route.query}|${route.category}`}
        initialQuery={route.query}
        initialCategory={route.category}
      />
    );
  } else if (route.page === 'event') {
    content = <EventDetail key={route.eventId} event={selectedEvent} />;
  } else if (route.page === 'login') {
    content = <Login key={route.next} next={route.next} onNotice={showToast} />;
  } else if (route.page === 'register') {
    content = <Register key={route.next} next={route.next} onNotice={showToast} />;
  } else if (route.page === 'account') {
    content = <Account onNotice={showToast} />;
  } else {
    content = <Home />;
  }

  return (
    <div className="app">
      <Navbar currentPage={route.page} onNotice={showToast} />
      <main>{content}</main>
      <Footer apiStatus={apiStatus} />
      <Toast message={toast} />
    </div>
  );
}
