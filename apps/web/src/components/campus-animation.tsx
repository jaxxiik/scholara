'use client';
import { useState } from 'react';
/** Animated WebP keeps the GIF's eight-second cycle smaller on mobile. */
export function CampusAnimation() {
  const [paused, setPaused] = useState(false);
  return (
    <section className="campus-banner container" aria-label="Your next chapter">
      <div>
        <p className="eyebrow">A future worth walking towards</p>
        <p>Together, towards your next chapter.</p>
      </div>
      <div className="campus-art">
        <picture key={String(paused)}>
          <source
            media="(prefers-reduced-motion: reduce)"
            srcSet="/illustrations/campus-walk-still.webp"
            type="image/webp"
          />
          <source
            srcSet={
              '/illustrations/campus-walk' + (paused ? '-still.webp' : '.webp')
            }
            type="image/webp"
          />
          {/* Native picture is intentional: retain animated frames and reduced-motion media selection. */}
          <img
            src={
              paused
                ? '/illustrations/campus-walk-still.webp'
                : '/illustrations/campus-walk.gif'
            }
            width={360}
            height={202}
            alt="A 3D cartoon boy and girl holding hands as they walk towards a university."
          />
        </picture>
        <button
          type="button"
          className="secondary animation-control"
          aria-pressed={paused}
          onClick={() => setPaused(!paused)}
        >
          {paused ? 'Play animation' : 'Pause animation'}
        </button>
      </div>
    </section>
  );
}
