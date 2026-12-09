import React, { type CSSProperties } from 'react';
import { Link } from 'react-router-dom';

import { TRAIL_CARDS } from '../components/trail/cards';
import { ARTBOARD_W } from '../components/trail/pathData';
import { TrailFooter, TrailNav } from '../components/trail/TrailChrome';
import { v2BodyClassName, v2ColumnClassName } from '../components/caseStudyV2/styles';

/** Match trail homepage rail inset so nav/footer align with /v2. */
const TRAIL_INLINE_PAD = `calc(min(100vw, 1920px) * ${TRAIL_CARDS[0].left} / ${ARTBOARD_W})`;

const titleClassName =
  'font-heading text-ink text-[clamp(2.25rem,5vw,3.75rem)] font-bold leading-[1.05] tracking-[-0.03em]';

const homeCtaClassName =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-cobalt px-7 py-3.5 text-base font-medium leading-[1.3] text-paper transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]';

export function NotFound() {
  return (
    <div
      className="home-trail min-h-screen min-w-0 bg-paper font-heading text-ink antialiased"
      style={{ '--trail-inline': TRAIL_INLINE_PAD } as CSSProperties}
    >
      <TrailNav homeTo="/v2" />

      <main id="main-content">
        <div className={`${v2ColumnClassName} py-16 md:py-24 lg:py-32`}>
          <p className="mb-4 font-mono text-2xl tracking-[0.02em] text-ink/50 md:text-3xl">
            404
          </p>
          <h1 className={`${titleClassName} mb-6`}>
            Looks like this one&apos;s off-trail.
          </h1>
          <p className={`${v2BodyClassName} mb-8 max-w-xl`}>
            The link may be outdated, or the page may have moved. Head back home
            to explore recent work.
          </p>
          <Link to="/v2" className={homeCtaClassName}>
            Back to home
          </Link>
        </div>
      </main>

      <TrailFooter />
    </div>
  );
}
