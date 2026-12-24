import { useState } from 'react';
import SmartImage from './SmartImage.jsx';
import { HERO_IMAGE } from '../data/events.js';
import { SearchIcon, ArrowRightIcon } from './Icons.jsx';

export default function Hero() {
  const [term, setTerm] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const query = term.trim();
    window.location.hash = query
      ? `#/explore?q=${encodeURIComponent(query)}`
      : '#/explore';
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-media" aria-hidden="true">
        <SmartImage
          src={HERO_IMAGE.image}
          alt=""
          className="hero-photo"
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <div className="hero-overlay" aria-hidden="true" />

      <div className="container hero-inner">
        <div className="hero-copy">
          <p className="eyebrow">Event Management Portal</p>
          <h1 id="hero-title">
            Find your next
            <span className="hero-accent"> unforgettable </span>
            event.
          </h1>
          <p className="hero-lead">
            Discover concerts, conferences, hackathons, workshops and cultural
            nights near you — all in one place.
          </p>

          <form className="hero-search" role="search" onSubmit={handleSubmit}>
            <span className="search-icon" aria-hidden="true">
              <SearchIcon />
            </span>
            <label className="sr-only" htmlFor="hero-search-input">
              Search events by name, category or location
            </label>
            <input
              id="hero-search-input"
              type="search"
              placeholder="Search events, categories or locations"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              autoComplete="off"
            />
            <button type="submit" className="btn btn--primary hero-search-btn">
              Search
            </button>
          </form>

          <div className="hero-actions">
            <a className="btn btn--glass" href="#/explore">
              Explore Events
              <ArrowRightIcon />
            </a>
            <a className="btn btn--link-light" href="#categories">
              Browse categories
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
