import SmartImage from './SmartImage.jsx';
import { getCategory } from '../data/events.js';
import { formatDate } from '../lib/format.js';
import { CalendarIcon, PinIcon, ArrowRightIcon } from './Icons.jsx';

export default function EventCard({ event }) {
  const category = getCategory(event.category);
  const detailsHref = `#/events/${event.id}`;

  return (
    <article className="event-card">
      <a className="event-card-media" href={detailsHref} tabIndex={-1} aria-hidden="true">
        <SmartImage
          src={event.image}
          alt=""
          className="event-card-img"
        />
        {category && <span className="event-card-badge">{category.name}</span>}
      </a>

      <div className="event-card-body">
        <p className="event-card-date">
          <CalendarIcon width={15} height={15} />
          {formatDate(event.date)}
        </p>

        <h3 className="event-card-title">
          <a href={detailsHref}>{event.title}</a>
        </h3>

        <p className="event-card-meta">
          <PinIcon width={15} height={15} />
          <span>
            {event.venue}, {event.location}
          </span>
        </p>

        <p className="event-card-desc">{event.shortDescription}</p>

        <div className="event-card-footer">
          <a className="event-card-link" href={detailsHref}>
            View Details
            <ArrowRightIcon width={16} height={16} />
          </a>
        </div>
      </div>
    </article>
  );
}
