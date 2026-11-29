import ThenNowSlider from './ThenNowSlider';
import type { Pair } from '../types';

interface PairCardProps {
  pair: Pair;
  onOpenPair: (pair: Pair) => void;
}

export default function PairCard({ pair, onOpenPair }: PairCardProps) {
  return (
    <article className="card">
      <button
        className="card-slider-button"
        type="button"
        onClick={() => onOpenPair(pair)}
        aria-label={`Open ${pair.title}`}
      >
        <ThenNowSlider pair={pair} />
      </button>
      <div className="card-body">
        <h3>{pair.title}</h3>
        <p className="card-meta">
          {pair.place} · <span className="then-year num">{pair.oldYear}</span> →{' '}
          <span className="num">{pair.newYear}</span>
        </p>
        <p className="card-story">{pair.story}</p>
        <div className="card-foot">
          <span className="status-pill">{pair.status}</span>
          <button
            className="button button-secondary button-small"
            type="button"
            onClick={() => onOpenPair(pair)}
          >
            View pair
          </button>
        </div>
      </div>
    </article>
  );
}
