import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Toast from './components/Toast.jsx';
import Home from './pages/Home.jsx';
import Explore from './pages/Explore.jsx';
import EventDetail from './pages/EventDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Account from './pages/Account.jsx';
import MyBookings from './pages/MyBookings.jsx';
import OrganizerDashboard from './pages/OrganizerDashboard.jsx';
import OrganizerEventNew from './pages/OrganizerEventNew.jsx';
import OrganizerEventEdit from './pages/OrganizerEventEdit.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import OrganizerOnly from './components/OrganizerOnly.jsx';
import AdminOnly from './components/AdminOnly.jsx';
import { useAuth } from './context/AuthContext.jsx';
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
    } else if (route.page === 'my-bookings' && !auth.user) {
      window.location.replace('#/login?next=%2Fmy-bookings');
    } else if ((route.page === 'login' || route.page === 'register') && auth.user) {
      // Send the signed-in user back to the page that asked for login.
      window.location.replace(`#${route.next || '/account'}`);
    }
  }, [route.page, route.next, auth.status, auth.user]);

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
    content = <EventDetail key={route.eventId} eventId={route.eventId} onNotice={showToast} />;
  } else if (route.page === 'login') {
    content = <Login key={route.next} next={route.next} onNotice={showToast} />;
  } else if (route.page === 'register') {
    content = <Register key={route.next} next={route.next} onNotice={showToast} />;
  } else if (route.page === 'account') {
    content = <Account onNotice={showToast} />;
  } else if (route.page === 'my-bookings') {
    content = <MyBookings key={auth.user?.id || 'my-bookings'} onNotice={showToast} />;
  } else if (route.page === 'organizer') {
    content = (
      <OrganizerOnly>
        <OrganizerDashboard key={auth.user?.id || 'organizer'} onNotice={showToast} />
      </OrganizerOnly>
    );
  } else if (route.page === 'organizer-new') {
    content = (
      <OrganizerOnly>
        <OrganizerEventNew key={auth.user?.id || 'new'} onNotice={showToast} />
      </OrganizerOnly>
    );
  } else if (route.page === 'organizer-edit') {
    content = (
      <OrganizerOnly>
        <OrganizerEventEdit key={route.eventId} eventId={route.eventId} onNotice={showToast} />
      </OrganizerOnly>
    );
  } else if (route.page === 'admin') {
    content = (
      <AdminOnly>
        <AdminDashboard
          key={`${route.section || 'overview'}|${route.applicationId || ''}|${auth.user?.id || ''}`}
          section={route.section || 'overview'}
          applicationId={route.applicationId || null}
          onNotice={showToast}
        />
      </AdminOnly>
    );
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
