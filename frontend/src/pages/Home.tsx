import PairCard from '../components/PairCard';
import ThenNowSlider from '../components/ThenNowSlider';
import type { Pair } from '../types';

interface HomeProps {
  pairs: Pair[];
  loading?: boolean;
  onOpenPair: (pair: Pair) => void;
  onBrowse: () => void;
  onSubmit: () => void;
}

export default function Home({
  pairs,
  loading,
  onOpenPair,
  onBrowse,
  onSubmit,
}: HomeProps) {
  const approved = pairs.filter((pair) => pair.status === 'approved');
  const featured =
    approved.find((pair) => pair.id === 'seed-badshahi-mosque') ?? approved[0];
  const preview = approved.slice(0, 3);

  // Archive numbers are computed from the approved pairs, so they stay
  // right as admins approve new submissions.
  const placeCount = new Set(approved.map((pair) => pair.place)).size;
  const years = approved.flatMap((pair) => [pair.oldYear, pair.newYear]);
  const span = years.length ? Math.max(...years) - Math.min(...years) : 0;

  return (
    <div>
      <section className="hero">
        <p className="eyebrow">
          <span className="dot">●</span> Lahore · Re-photography
        </p>
        <h1 className="hero-title">
          Lahore, in the same frame.
          <span className="hero-years num">1849 — 2026</span>
        </h1>
        <p className="hero-sub">
          An old photo and a new photo from the exact same spot. Drag the slider
          and watch the city change — and stay the same.
        </p>
        <div className="hero-ctas">
          <button className="button" type="button" onClick={onBrowse}>
            Browse pairs
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={onSubmit}
          >
            Submit a pair
          </button>
        </div>
      </section>

      {featured && (
        <section className="hero-feature" aria-label="Featured pair">
          <ThenNowSlider pair={featured} large />
          <div className="hero-feature-caption">
            <p>
              <strong>{featured.title}</strong> — {featured.place}
            </p>
            <p className="num">
              Then {featured.oldYear} · Now {featured.newYear}
            </p>
          </div>
        </section>
      )}

      <section className="stats" aria-label="Archive in numbers">
        <div className="stat">
          <div className="stat-value num">{placeCount}</div>
          <div className="stat-label">
            {placeCount === 1 ? 'Place in Lahore' : 'Places in Lahore'}
          </div>
        </div>
        <div className="stat">
          <div className="stat-value num">
            {span} <span className="amber">years</span>
          </div>
          <div className="stat-label">From the oldest to the newest photo</div>
        </div>
        <div className="stat">
          <div className="stat-value num">{approved.length * 2}</div>
          <div className="stat-label">
            Photos, in {approved.length}{' '}
            {approved.length === 1 ? 'pair' : 'pairs'}
          </div>
        </div>
        <div className="stat">
          <div className="stat-value num">1</div>
          <div className="stat-label">
            Rule: pairs only, never a single photo
          </div>
        </div>
      </section>

      <section className="section" aria-label="Latest pairs">
        <div className="section-head">
          <div>
            <h2>Latest pairs</h2>
            <p>
              Approved pairs from the archive — every one a then and a now, from
              the same spot.
            </p>
          </div>
          <button
            className="button button-secondary"
            type="button"
            onClick={onBrowse}
          >
            View all
          </button>
        </div>
        {preview.length === 0 ? (
          <p className="empty">
            {loading ? 'Loading pairs…' : 'No approved pairs yet.'}
          </p>
        ) : (
          <div className="grid">
            {preview.map((pair) => (
              <PairCard key={pair.id} pair={pair} onOpenPair={onOpenPair} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
