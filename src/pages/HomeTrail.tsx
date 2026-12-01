import React, { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, type MotionValue } from 'framer-motion';

import { Topo } from '../components/trail/Topo';
import { Trail, type Edges } from '../components/trail/Trail';
import { TRIP_LABEL_CLASS } from '../components/trail/trips';
import { useScrollTick } from '../components/trail/useScrollTick';

const EMAIL = 'hello@kstew.co';
const LINKEDIN_URL = 'https://linkedin.com/in/kylestewart100';
const TAGLINE = 'Kyle Stewart: content designer, among other things.';
const HERO_IMAGE = '/images/hero-trail-duotone.jpg';
const NAV_HEIGHT = 72; // 4.5rem

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** Preview of the trail homepage iteration — served at /v2 until launch. */
export function HomeTrail() {
  const contactHref = `mailto:${EMAIL}`;
  const navRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const heroEdgeRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLSpanElement>(null);
  const heroFill = useMotionValue(0);
  const heroOrigin = useMotionValue(0.34);
  const footerFill = useMotionValue(0);
  const footerOrigin = useMotionValue(0.742);
  const edges = useMemo<Edges>(
    () => ({
      heroFill,
      heroOrigin,
      footerFill,
      footerOrigin,
      footerRef,
      heroEdgeRef,
      startRef,
    }),
    [heroFill, heroOrigin, footerFill, footerOrigin],
  );

  // Hero-relative veil: 0 at hero top → 1 when hero bottom reaches the sticky nav.
  useScrollTick(heroRef, (viewportTop) => {
    const hero = heroRef.current;
    const nav = navRef.current;
    if (!hero || !nav) return;

    const headerOffset = nav.getBoundingClientRect().height || NAV_HEIGHT;
    const rect = hero.getBoundingClientRect();
    const navBottom = viewportTop + headerOffset;
    const range = Math.max(1, rect.height - headerOffset);
    const progress = clamp01(1 - (rect.bottom - navBottom) / range);

    nav.style.setProperty('--nav-veil', String(progress));
  });

  return (
    <main className="home-trail min-w-0 bg-paper font-heading text-ink antialiased">
      <nav
        ref={navRef}
        className="home-trail__nav sticky top-0 z-50 flex h-[4.5rem] items-center"
        style={{ '--nav-veil': 0 } as React.CSSProperties}
      >
        <div className="container mx-auto grid max-w-6xl w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-6 md:px-12">
          <Link
            to="/v2"
            aria-label="Kyle Stewart, home"
            className="justify-self-start inline-flex items-center transition-opacity hover:opacity-80"
          >
            <TrailKBadge />
          </Link>
          <p className="min-w-0 truncate text-center font-mono text-base font-medium leading-none tracking-[-0.01em] text-snow">
            <span className="md:hidden">Kyle Stewart</span>
            <span className="hidden md:inline">{TAGLINE}</span>
          </p>
          <div className="justify-self-end">
            <a
              href={contactHref}
              className="inline-flex items-center whitespace-nowrap rounded-full bg-paper px-6 py-3 text-base font-medium leading-none tracking-[0.02em] text-ink transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]"
            >
              Contact me
            </a>
          </div>
        </div>
      </nav>

      <header
        ref={heroRef}
        className="relative -mt-[4.5rem] min-h-[560px] w-full overflow-hidden pt-[4.5rem] md:aspect-[1912/1115] md:min-h-0"
      >
        <img
          src={HERO_IMAGE}
          alt="Kyle in a cap and sunglasses in front of a mountain lake, washed in cobalt"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <h1 className="relative mt-16 flex flex-col gap-2 px-5 text-[clamp(64px,10.4vw,200px)] font-extrabold leading-[0.75] tracking-[-0.04em] text-snow sm:flex-row sm:justify-between md:absolute md:inset-x-[2.75%] md:top-[34%] md:mt-0 md:px-0">
          <span>
            Get out
            <span
              ref={startRef}
              aria-hidden="true"
              data-departed="false"
              className="relative z-[25] ml-[0.04em] inline-block size-[0.14em] box-border border-[0.025em] border-transparent bg-cobalt data-[departed=true]:border-cobalt data-[departed=true]:bg-paper"
            />
          </span>
          <span className="self-end sm:self-auto">Explore.</span>
        </h1>

        <EdgeStroke
          ref={heroEdgeRef}
          fill={heroFill}
          origin={heroOrigin}
          className="bottom-0"
        />
      </header>

      <section className="relative z-10 overflow-visible bg-paper" aria-label="Work">
        <Topo />
        <Trail edges={edges} />
      </section>

      <footer ref={footerRef} className="relative z-0 overflow-visible bg-cobalt px-6 py-16 text-paper">
        <EdgeStroke fill={footerFill} origin={footerOrigin} className="top-0" />
        <div className="mx-auto flex max-w-[1152px] flex-col gap-10">
          <h2 className="text-[clamp(64px,8vw,120px)] font-semibold leading-[0.95] tracking-[-0.04em]">
            Let&apos;s talk.
          </h2>
          <div className="flex flex-wrap gap-4">
            <a
              href={contactHref}
              className="whitespace-nowrap rounded-full bg-paper px-7 py-3.5 text-base font-medium leading-[1.3] text-ink transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]"
            >
              Contact me
            </a>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-paper px-7 py-3.5 text-base font-medium leading-[1.3] text-paper transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-paper/10 active:scale-[0.97]"
            >
              LinkedIn
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
                className="opacity-75"
              >
                <path
                  d="M5.25 12.75L12.75 5.25M6 5.25h6.75V12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          </div>
          <div className="h-px w-full bg-paper/20" />
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex max-w-[576px] items-center gap-4">
              <img
                src="/images/k-badge-reversed.svg"
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 opacity-75"
                decoding="async"
              />
              <p className={TRIP_LABEL_CLASS}>
                Made with care across California, New Zealand, and many other places with support
                from excellent friends.
              </p>
            </div>
            <p className="font-mono text-sm leading-[1.05] opacity-75">
              © Kyle Stewart 2026 · All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}

/** Edge stroke that fills cobalt outward from where the trail meets it, driven by scroll. */
const EdgeStroke = React.forwardRef<
  HTMLDivElement,
  {
    fill: MotionValue<number>;
    origin: MotionValue<number>;
    className: string;
  }
>(function EdgeStroke({ fill, origin, className }, ref) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 h-1 bg-mist/60 ${className}`}
    >
      <motion.div style={{ scaleX: fill, originX: origin }} className="h-full w-full bg-cobalt" />
    </div>
  );
});

function TrailKBadge() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 40 40"
      className="block h-9 w-9 shrink-0"
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="16.67" fill="#F4EFE6" />
      <g stroke="#131B3D" strokeWidth="2.625" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M15.8 10.8v18.3" />
        <path d="M26.3 13.6l-10.5 8.7" />
        <path d="M17.3 21l8.5 7.8" />
      </g>
    </svg>
  );
}
