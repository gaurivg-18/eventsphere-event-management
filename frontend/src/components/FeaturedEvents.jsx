import { EVENTS } from '../data/events.js';
import EventGrid from './EventGrid.jsx';
import { ArrowRightIcon } from './Icons.jsx';

export default function FeaturedEvents() {
  return (
    <section id="featured" className="section" aria-labelledby="featured-title">
      <div className="container">
        <div className="section-head section-head--split">
          <div>
            <p className="eyebrow">Featured events</p>
            <h2 id="featured-title">Popular events to explore</h2>
            <p className="section-text">
              Eight demo events across technology, music, culture, sports and
              hands-on learning.
            </p>
          </div>
          <a className="link-arrow" href="#/explore">
            Explore all events
            <ArrowRightIcon width={16} height={16} />
          </a>
        </div>

        <EventGrid events={EVENTS} />
      </div>
    </section>
  );
}
