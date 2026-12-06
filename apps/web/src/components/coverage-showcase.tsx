export function CoverageShowcase() {
  return (
    <div className="showcase-scene" data-reveal>
      <div className="architectural-grid" aria-hidden="true" />
      <div className="showcase-orbit orbit-one" aria-hidden="true" />
      <div className="showcase-orbit orbit-two" aria-hidden="true" />
      <div className="coverage-showcase">
        <div className="showcase-top">
          <span className="showcase-mark">s*</span>
          <span>THE FULL PICTURE</span>
          <span aria-hidden="true">↗</span>
        </div>
        <p className="eyebrow">Before you apply</p>
        <h2>
          Real Cost
          <br />
          &amp; Coverage
        </h2>
        <p>
          Know what’s covered.
          <br />
          Plan for what isn’t.
        </p>
        <div className="coverage-rows">
          {[
            { name: 'Tuition', label: 'Coverage', style: 'tuition' },
            { name: 'Living Stipend', label: 'Living costs', style: 'living' },
            { name: 'Travel Grant', label: 'Travel costs', style: 'travel' },
          ].map((row) => (
            <div key={row.name}>
              <div className="coverage-label">
                <strong>{row.name}</strong>
                <span>{row.label}</span>
              </div>
              <div className={'coverage-bar ' + row.style} aria-hidden="true">
                <span />
              </div>
            </div>
          ))}
        </div>
        <div className="showcase-note">
          <span aria-hidden="true">✳</span>
          <span>
            Illustrative interface · Not a funding offer.
            <br />
            Actual amounts depend on each scholarship.
          </span>
        </div>
      </div>
      <div className="showcase-stamp">
        <span aria-hidden="true">✓</span> Clarity comes first
      </div>
      <span className="showcase-coordinate" aria-hidden="true">
        01 — YOUR NEXT CHAPTER
      </span>
    </div>
  );
}
