import ThenNowSlider from '../components/ThenNowSlider';
import type { Pair } from '../types';

interface PairDetailProps {
  pair: Pair;
  pairs: Pair[];
  onBack: () => void;
  onOpenPair: (pair: Pair) => void;
}

/** Live pairs store the Cognito user id; never show a raw id publicly. */
function displaySubmitter(value: string): string {
  return /^[0-9a-f-]{36}$/i.test(value) || /^google_/i.test(value)
    ? 'Community contributor'
    : value;
}

export default function PairDetail({
  pair,
  pairs,
  onBack,
  onOpenPair,
}: PairDetailProps) {
  const approved = pairs.filter((item) => item.status === 'approved');
  const index = approved.findIndex((item) => item.id === pair.id);
  const prev = index > 0 ? approved[index - 1] : undefined;
  const next =
    index >= 0 && index < approved.length - 1 ? approved[index + 1] : undefined;

  return (
    <section className="section fade-up">
      <button className="back-link" type="button" onClick={onBack}>
        ← Back to browse
      </button>
      <h2 className="detail-title">{pair.title}</h2>
      <p className="detail-meta">
        {pair.place} · Then{' '}
        <span className="then-year num">{pair.oldYear}</span> · Now{' '}
        <span className="num">{pair.newYear}</span> ·{' '}
        <span className="status-pill">{pair.status}</span>
      </p>
      <ThenNowSlider pair={pair} large />
      <div className="detail-grid">
        <div>
          <h3>The story</h3>
          <p>{pair.story}</p>
          {(pair.thenSource || pair.nowSource) && (
            <section className="credits" aria-label="Photo credits">
              <h3>Photo credits</h3>
              {pair.thenSource && (
                <p>
                  Then ({pair.oldYear}) — {pair.thenSource.attribution},{' '}
                  {pair.thenSource.licence}. Source:{' '}
                  <a
                    href={pair.thenSource.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {pair.thenSource.pageUrl}
                  </a>
                  {pair.thenSource.note && (
                    <>
                      {' '}
                      <span className="credits-note">
                        {pair.thenSource.note}
                      </span>
                    </>
                  )}
                </p>
              )}
              {pair.nowSource && (
                <p>
                  Now ({pair.newYear}) — {pair.nowSource.attribution},{' '}
                  {pair.nowSource.licence}. Source:{' '}
                  <a
                    href={pair.nowSource.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {pair.nowSource.pageUrl}
                  </a>
                  {pair.nowSource.note && (
                    <>
                      {' '}
                      <span className="credits-note">
                        {pair.nowSource.note}
                      </span>
                    </>
                  )}
                </p>
              )}
            </section>
          )}
        </div>
        <dl className="detail-list">
          <div>
            <dt>Place</dt>
            <dd>{pair.place}</dd>
          </div>
          <div>
            <dt>Old photo year</dt>
            <dd className="num">{pair.oldYear}</dd>
          </div>
          <div>
            <dt>New photo year</dt>
            <dd className="num">{pair.newYear}</dd>
          </div>
          <div>
            <dt>Submitted by</dt>
            <dd>{displaySubmitter(pair.submittedBy)}</dd>
          </div>
          <div>
            <dt>Submitted</dt>
            <dd>{new Date(pair.createdAt).toLocaleDateString()}</dd>
          </div>
        </dl>
      </div>
      <nav className="detail-nav" aria-label="Browse neighbouring pairs">
        {prev ? (
          <button
            className="button button-secondary"
            type="button"
            onClick={() => onOpenPair(prev)}
          >
            ← {prev.place}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button
            className="button button-secondary"
            type="button"
            onClick={() => onOpenPair(next)}
          >
            {next.place} →
          </button>
        )}
      </nav>
    </section>
  );
}
