import EventGrid from './EventGrid.jsx';
import { ArrowRightIcon } from './Icons.jsx';

const SECTION_TEXT = {
  loading: 'Loading published events from EventSphere.',
  ready: 'Upcoming published events from EventSphere organizers.',
  fallback: 'The server is not available. Sample events are shown for now.',
  error: 'Published events could not be loaded.',
};

export default function FeaturedEvents({ events = [], state = 'loading', error = '', onRetry }) {
  const count = events.length;

  return (
    <section id="featured" className="section" aria-labelledby="featured-title">
      <div className="container">
        <div className="section-head section-head--split">
          <div>
            <p className="eyebrow">Featured events</p>
            <h2 id="featured-title">Popular events to explore</h2>
            <p className="section-text">{SECTION_TEXT[state] || SECTION_TEXT.loading}</p>
          </div>
          <a className="link-arrow" href="#/explore">
            Explore all events
            <ArrowRightIcon width={16} height={16} />
          </a>
        </div>

        {state === 'fallback' && (
          <p className="discovery-note" role="status">
            These are sample events from the demo list. They will be replaced when the server is
            available again.
          </p>
        )}

        {state === 'loading' && (
          <div className="discovery-state" role="status">
            <span className="discovery-spinner" aria-hidden="true" />
            <h3>Loading events</h3>
            <p>Please wait while we load published events.</p>
          </div>
        )}

        {state === 'error' && (
          <div className="discovery-state discovery-state--error" role="alert">
            <h3>Could not load events</h3>
            <p>{error || 'The server did not answer. Try again.'}</p>
            <button type="button" className="btn btn--primary" onClick={onRetry}>
              Try again
            </button>
          </div>
        )}

        {state === 'ready' && count === 0 && (
          <div className="discovery-state">
            <h3>No events yet</h3>
            <p>No events are published yet. Check back soon, or explore the site in the meantime.</p>
            <a className="btn btn--primary" href="#/explore">
              Explore Events
            </a>
          </div>
        )}

        {(state === 'ready' || state === 'fallback') && count > 0 && <EventGrid events={events} />}
      </div>
    </section>
  );
}
