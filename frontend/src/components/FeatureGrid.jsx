import SmartImage from './SmartImage.jsx';
import { ABOUT_IMAGE } from '../data/events.js';
import { ArrowRightIcon } from './Icons.jsx';

const PILLARS = [
  {
    tag: 'Discover',
    title: 'Find events that fit',
    text: 'Search by name, category or city, then browse rich event cards with real cover photos.',
    tone: 'violet',
  },
  {
    tag: 'Host',
    title: 'Share your event',
    text: 'Organizers publish events with schedules, venues and images from one dashboard.',
    tone: 'coral',
  },
  {
    tag: 'Book',
    title: 'Reserve your seat',
    text: 'Participants register for published events with a secure account and manage bookings in one place.',
    tone: 'teal',
  },
];

const ROADMAP = [
  {
    stage: 'Stage 1',
    title: 'Foundation',
    detail: 'Project structure, build tooling and base API.',
    state: 'done',
  },
  {
    stage: 'Stage 2',
    title: 'Discovery UI',
    detail: 'Event cards, categories, search and detail view.',
    state: 'done',
  },
  {
    stage: 'Stage 3',
    title: 'Accounts & database',
    detail: 'PostgreSQL schema, sign-up, login, roles and organizer applications.',
    state: 'done',
  },
  {
    stage: 'Stage 4',
    title: 'Organizer dashboard',
    detail: 'Organizer event tools, image uploads and publishing.',
    state: 'done',
  },
  {
    stage: 'Stage 5',
    title: 'Participant experience',
    detail: 'Database-driven discovery, event registration and My Bookings.',
    state: 'done',
  },
  {
    stage: 'Stage 6',
    title: 'Admin dashboard',
    detail: 'Organizer application review, user roles and event management.',
    state: 'done',
  },
];

const STATE_LABEL = { done: 'Complete', next: 'Next', planned: 'Planned' };

export default function FeatureGrid() {
  return (
    <section id="about" className="section section--about" aria-labelledby="about-title">
      <div className="container">
        <div className="about-layout">
          <div className="about-copy">
            <p className="eyebrow">About EventSphere</p>
            <h2 id="about-title">One place to discover, host and celebrate</h2>
            <p className="about-lead">
              EventSphere is an event management portal for attendees,
              organizers and admins. It brings event discovery, registration,
              event management and platform administration into a single,
              visual experience.
            </p>
            <p className="about-note">
              Published events come from EventSphere organizers. Participants
              can register for events and manage their bookings from one place.
            </p>
            <a className="btn btn--dark" href="#/explore">
              Browse all events
              <ArrowRightIcon />
            </a>
          </div>

          <div className="about-media">
            <SmartImage
              src={ABOUT_IMAGE}
              alt="Audience at a technology conference"
              className="about-img"
            />
          </div>
        </div>

        <div className="feature-grid">
          {PILLARS.map((pillar) => (
            <article key={pillar.tag} className={`feature-card feature-card--${pillar.tone}`}>
              <span className="feature-tag">{pillar.tag}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.text}</p>
            </article>
          ))}
        </div>

        <h3 className="roadmap-heading">Roadmap</h3>
        <ol className="roadmap">
          {ROADMAP.map((item) => (
            <li key={item.stage} className={`roadmap-item roadmap-item--${item.state}`}>
              <div className="roadmap-top">
                <span className="roadmap-stage">{item.stage}</span>
                <span className="roadmap-state">{STATE_LABEL[item.state]}</span>
              </div>
              <h4>{item.title}</h4>
              <p>{item.detail}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
