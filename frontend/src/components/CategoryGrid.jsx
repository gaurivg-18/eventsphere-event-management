import { CATEGORIES } from '../data/events.js';
import SmartImage from './SmartImage.jsx';
import { ArrowRightIcon } from './Icons.jsx';

export default function CategoryGrid({ events = null }) {
  return (
    <section id="categories" className="section" aria-labelledby="categories-title">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Browse by interest</p>
          <h2 id="categories-title">Explore categories</h2>
          <p className="section-text">
            Pick a category to see every related event.
          </p>
        </div>

        <div className="category-grid">
          {CATEGORIES.map((category) => {
            // Counts come from the loaded events. While loading, or when the
            // event request failed, the count is hidden.
            const count = Array.isArray(events)
              ? events.filter((event) => event.category === category.id).length
              : null;

            return (
              <a
                key={category.id}
                className="category-card"
                href={`#/explore?category=${category.id}`}
              >
                <SmartImage
                  src={category.image}
                  alt={`${category.name} events`}
                  className="category-img"
                />
                <span className="category-shade" aria-hidden="true" />
                <span className="category-info">
                  <span className="category-name">{category.name}</span>
                  <span className="category-blurb">{category.blurb}</span>
                  <span className="category-meta">
                    {count === null
                      ? 'View events'
                      : `${count} ${count === 1 ? 'event' : 'events'}`}
                    <ArrowRightIcon width={15} height={15} />
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
