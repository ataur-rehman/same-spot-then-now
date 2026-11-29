import { useMemo, useState } from 'react';
import PairCard from '../components/PairCard';
import { decadeOf, PLACES } from '../data/seedPairs';
import type { Pair } from '../types';

interface BrowseProps {
  pairs: Pair[];
  loading?: boolean;
  onOpenPair: (pair: Pair) => void;
}

export default function Browse({ pairs, loading, onOpenPair }: BrowseProps) {
  const [placeFilter, setPlaceFilter] = useState('All places');
  const [decadeFilter, setDecadeFilter] = useState('All decades');
  const [query, setQuery] = useState('');

  const approved = pairs.filter((pair) => pair.status === 'approved');
  // Featured places first, then any other place a contributor added.
  const placeOptions = [
    ...PLACES,
    ...[...new Set(approved.map((pair) => pair.place))]
      .filter((place) => !(PLACES as readonly string[]).includes(place))
      .sort(),
  ];

  const decades = useMemo(() => {
    const values = new Set(approved.map((pair) => decadeOf(pair.oldYear)));
    return [...values].sort();
  }, [approved]);

  const filtered = approved.filter((pair) => {
    const placeOk = placeFilter === 'All places' || pair.place === placeFilter;
    const decadeOk =
      decadeFilter === 'All decades' || decadeOf(pair.oldYear) === decadeFilter;
    const q = query.trim().toLowerCase();
    const queryOk =
      !q ||
      pair.title.toLowerCase().includes(q) ||
      pair.place.toLowerCase().includes(q);
    return placeOk && decadeOk && queryOk;
  });

  return (
    <section className="section fade-up">
      <div className="page-head">
        <p className="eyebrow">Archive</p>
        <h2>Browse pairs</h2>
        <p className="lede">
          Every post is a pair: an old photo and a new photo taken from the
          exact same spot in Lahore. Drag the slider to compare.
        </p>
      </div>

      <div className="filters">
        <div className="filters-top">
          <input
            className="search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by place or title…"
            aria-label="Search pairs by place or title"
          />
          <span className="filter-count num">
            {filtered.length} of {approved.length} approved pairs
          </span>
        </div>
        <div className="pill-row" aria-label="Filter by place">
          <span className="pill-label">Place</span>
          {['All places', ...placeOptions].map((place) => (
            <button
              key={place}
              type="button"
              className={placeFilter === place ? 'pill active' : 'pill'}
              aria-pressed={placeFilter === place}
              onClick={() => setPlaceFilter(place)}
            >
              {place}
            </button>
          ))}
        </div>
        <div
          className="timeline"
          aria-label="Filter by decade of the old photo"
        >
          <span className="pill-label">Then</span>
          {['All decades', ...decades].map((decade) => (
            <button
              key={decade}
              type="button"
              className={decadeFilter === decade ? 'pill active' : 'pill'}
              aria-pressed={decadeFilter === decade}
              onClick={() => setDecadeFilter(decade)}
            >
              <span className="num">{decade}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="empty">
          {loading
            ? 'Loading pairs…'
            : 'No approved pairs match these filters yet. Try clearing a filter.'}
        </p>
      ) : (
        <div className="grid">
          {filtered.map((pair) => (
            <PairCard key={pair.id} pair={pair} onOpenPair={onOpenPair} />
          ))}
        </div>
      )}
    </section>
  );
}
