import { useState } from 'react';
import SmartImage from '../components/SmartImage.jsx';
import { getCategory } from '../data/events.js';
import { formatDateSpan, formatTimeSpan } from '../lib/format.js';
import { CalendarIcon, PinIcon, ArrowRightIcon } from '../components/Icons.jsx';

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter((word) => /^[A-Za-z]/.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export default function EventDetail({ event }) {
  const [showNotice, setShowNotice] = useState(false);

  if (!event) {
    return (
      <section className="section">
        <div className="container">
          <div className="empty-state">
            <h1>Event not found</h1>
            <p>This event is not in the demo list. Explore other events instead.</p>
            <a className="btn btn--primary" href="#/explore">
              Back to Explore Events
            </a>
          </div>
        </div>
      </section>
    );
  }

  const category = getCategory(event.category);
  const dateLabel = formatDateSpan(event.date, event.endDate);
  const timeLabel = formatTimeSpan(event.date, event.endDate);

  return (
    <div className="detail-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href="#/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="#/explore">Explore Events</a>
          <span aria-hidden="true">/</span>
          {category ? (
            <a href={`#/explore?category=${category.id}`}>{category.name}</a>
          ) : (
            <span>Event</span>
          )}
        </nav>

        <div className="detail-hero">
          <SmartImage
            src={event.imageLarge}
            alt={`${event.title} cover photograph`}
            className="detail-hero-img"
            loading="eager"
            fetchPriority="high"
          />
          <div className="detail-hero-overlay" aria-hidden="true" />
          <div className="detail-hero-content">
            {category && (
              <a className="detail-category" href={`#/explore?category=${category.id}`}>
                {category.name}
              </a>
            )}
            <h1>{event.title}</h1>
            <p className="detail-tagline">{event.shortDescription}</p>
          </div>
        </div>

        <div className="detail-layout">
          <article className="detail-main">
            <ul className="detail-facts">
              <li>
                <CalendarIcon width={20} height={20} />
                <div>
                  <span>Date &amp; time</span>
                  <strong>{dateLabel}</strong>
                  <em>{timeLabel}</em>
                </div>
              </li>
              <li>
                <PinIcon width={20} height={20} />
                <div>
                  <span>Venue</span>
                  <strong>{event.venue}</strong>
                  <em>{event.location}</em>
                </div>
              </li>
            </ul>

            <section className="detail-section" aria-labelledby="about-event-title">
              <h2 id="about-event-title">About this event</h2>
              {event.description.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>

            <section className="detail-section" aria-labelledby="organizer-title">
              <h2 id="organizer-title">Organizer</h2>
              <div className="organizer-card">
                <span className="organizer-avatar" aria-hidden="true">
                  {getInitials(event.organizer.name)}
                </span>
                <div>
                  <strong>{event.organizer.name}</strong>
                  <span className="organizer-role">{event.organizer.role}</span>
                  <p>{event.organizer.bio}</p>
                  <p className="organizer-contact">
                    Contact: {event.organizer.email} (demo contact)
                  </p>
                </div>
              </div>
            </section>
          </article>

          <aside className="detail-side" aria-label="Event summary">
            <div className="booking-card">
              <p className="booking-label">Event summary</p>
              <h2>{event.title}</h2>

              <dl className="booking-facts">
                {category && (
                  <div>
                    <dt>Category</dt>
                    <dd>{category.name}</dd>
                  </div>
                )}
                <div>
                  <dt>Date</dt>
                  <dd>{dateLabel}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{timeLabel}</dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>{event.venue}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{event.location}</dd>
                </div>
              </dl>

              <button
                type="button"
                className="btn btn--primary btn--block"
                onClick={() => setShowNotice(true)}
              >
                Register Now
                <ArrowRightIcon width={17} height={17} />
              </button>

              {showNotice && (
                <p className="booking-notice" role="status">
                  Registration is not open yet. Accounts and booking arrive in a
                  later stage.
                </p>
              )}

              <p className="booking-hint">
                Demo listing. This page does not take real registrations or payments.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
