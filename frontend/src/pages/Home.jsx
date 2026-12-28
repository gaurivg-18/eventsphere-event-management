import { useCallback, useEffect, useState } from 'react';
import Hero from '../components/Hero.jsx';
import CategoryGrid from '../components/CategoryGrid.jsx';
import FeaturedEvents from '../components/FeaturedEvents.jsx';
import FeatureGrid from '../components/FeatureGrid.jsx';
import { ApiError, fetchPublicEvents } from '../lib/api.js';
import { EVENTS } from '../data/events.js';

export default function Home() {
  // state: loading | ready | fallback | error
  const [state, setState] = useState('loading');
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');

  // Published database events. Demo events are used only when the server
  // cannot be reached, and they are never mixed with database results.
  const loadEvents = useCallback(async () => {
    setState('loading');
    setError('');

    try {
      const data = await fetchPublicEvents();
      setEvents(Array.isArray(data.events) ? data.events : []);
      setState('ready');
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 0) {
        setEvents(EVENTS);
        setState('fallback');
        return;
      }
      setError(
        loadError instanceof ApiError
          ? loadError.message
          : 'Could not load events. Try again.'
      );
      setState('error');
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const showEvents = state === 'ready' || state === 'fallback';

  return (
    <>
      <Hero />
      <CategoryGrid events={showEvents ? events : null} />
      <FeaturedEvents
        events={showEvents ? events : []}
        state={state}
        error={error}
        onRetry={loadEvents}
      />
      <FeatureGrid />
    </>
  );
}
