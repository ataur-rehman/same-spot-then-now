interface AboutProps {
  onBrowse: () => void;
  onSubmit: () => void;
}

export default function About({ onBrowse, onSubmit }: AboutProps) {
  return (
    <section className="section fade-up">
      <div className="page-head">
        <p className="eyebrow">About</p>
        <h2>How it works</h2>
        <p className="lede">
          Re-photography is simple to explain and hard to do well: return to the
          exact spot where an old photo was taken, and take it again.
        </p>
      </div>

      <div className="about-grid">
        <article className="about-card">
          <span className="about-card-num">01</span>
          <h3>Find the spot</h3>
          <p>
            Pick an old photo of Lahore and work out where the photographer
            stood — the gate, the corner, the exact stretch of road.
          </p>
        </article>
        <article className="about-card">
          <span className="about-card-num">02</span>
          <h3>Take it again</h3>
          <p>
            Stand in that same spot and take the new photo. Same framing, same
            angle — that is what makes the comparison honest.
          </p>
        </article>
        <article className="about-card">
          <span className="about-card-num">03</span>
          <h3>Compare</h3>
          <p>
            Drag the slider. What changed, and what stayed the same, is visible
            in one frame — no captions needed.
          </p>
        </article>
      </div>

      <div className="about-rule">
        <h3>The one rule</h3>
        <p>
          Every post is a pair. A single photo is never accepted — a pair needs
          both a then and a now, from the same spot. An admin reviews every
          submission before it appears in the public gallery.
        </p>
      </div>

      <div className="section">
        <div className="section-head">
          <div>
            <h2>Photo sources</h2>
            <p>
              Every seed photo comes from Wikimedia Commons: public-domain old
              photographs and CC-licensed new photographs, with the source,
              licence and attribution shown on each pair&apos;s detail page. No
              photo in this archive is AI-generated.
            </p>
          </div>
        </div>
        <div className="button-row">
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
      </div>
    </section>
  );
}
