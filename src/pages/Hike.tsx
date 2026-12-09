import React from 'react';
import { Link } from 'react-router-dom';

import { HikeMap } from '../components/trail/HikeMap';

/** Focused Milford Track sandbox — topo + GPS only, no homepage chrome. */
export function Hike() {
  return (
    <main className="home-trail min-w-0 bg-paper font-heading text-ink antialiased">
      <header className="sticky top-0 z-50 flex h-14 items-center border-b border-cobalt/10 bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-[1920px] items-center justify-between gap-4 px-5 md:px-8">
          <Link
            to="/v2"
            className="font-mono text-sm text-cobalt/70 transition-opacity hover:opacity-100"
          >
            ← /v2
          </Link>
          <p className="min-w-0 truncate text-center font-mono text-sm font-medium tracking-[-0.01em] text-ink">
            Milford Track · GPS sandbox
          </p>
          <span className="w-[3.5rem]" aria-hidden="true" />
        </div>
      </header>

      <section className="relative overflow-visible bg-paper" aria-label="Milford Track map">
        <HikeMap />
      </section>
    </main>
  );
}
