import React, { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, type MotionValue } from 'framer-motion';

import { TRAIL_CARDS } from '../components/trail/cards';
import { ARTBOARD_W, TRAIL_CROP_Y_MIN } from '../components/trail/pathData';
import { Trail, type Edges } from '../components/trail/Trail';
import { TrailScrollSpy } from '../components/trail/TrailScrollSpy';
import { TRIP_LABEL_CLASS } from '../components/trail/trips';
import { useScrollTick } from '../components/trail/useScrollTick';

const EMAIL = 'hello@kstew.co';
const LINKEDIN_URL = 'https://linkedin.com/in/kylestewart100';
const HERO_IMAGE = '/images/hero-trail.jpg?v=3';
const NAV_HEIGHT = 72; // 4.5rem

/** Same max width as the trail artboard; left pad matches the first card’s edge. */
const TRAIL_RAIL = 'home-trail__rail mx-auto w-full max-w-[1920px]';
const TRAIL_INLINE_PAD = `calc(min(100vw, 1920px) * ${TRAIL_CARDS[0].left} / ${ARTBOARD_W})`;
/** First card hangs this far up into the hero (1/3 of its height over the seam). */
const FIRST_CARD_OVERLAP_ART =
  TRAIL_CROP_Y_MIN - TRAIL_CARDS[0].top; /* = height/3 */
const FIRST_CARD_OVERLAP = `calc(min(100vw, 1920px) * ${FIRST_CARD_OVERLAP_ART} / ${ARTBOARD_W})`;
/** Vertical center of the band between the nav and the first card. */
const HERO_COPY_TOP = `calc((4.5rem + 100% - ${FIRST_CARD_OVERLAP}) / 2)`;

/**
 * Hero duotone — cobalt #2F48D8 as the main color,
 * light wash #CCDAFB for highlights. Contrast 9, Midpoint 59, Mix 93.
 */
const HERO_DUOTONE_ID = 'hero-trail-duotone';
const HERO_DUOTONE_CONTRAST = 1 + 9 / 100;
const HERO_DUOTONE_MID = 59 / 100;
const HERO_DUOTONE_MIX = 93 / 100;
const HERO_SHADOW = [47 / 255, 72 / 255, 216 / 255] as const; // #2F48D8
const HERO_HIGHLIGHT = [204 / 255, 218 / 255, 251 / 255] as const; // #CCDAFB

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** Preview of the trail homepage iteration — served at /v2 until launch. */
export function HomeTrail() {
  const contactHref = `mailto:${EMAIL}`;
  const mainRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const heroEdgeRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLSpanElement>(null);
  /** Anchor below the supporting line — lead-in bends under the copy, not through it. */
  const bendRef = useRef<HTMLSpanElement>(null);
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
      bendRef,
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
    <main
      ref={mainRef}
      className="home-trail min-w-0 bg-paper font-heading text-ink antialiased"
      style={
        {
          '--trail-inline': TRAIL_INLINE_PAD,
          '--hero-copy-top': HERO_COPY_TOP,
        } as React.CSSProperties
      }
    >
      <TrailScrollSpy rootRef={mainRef} />
      <nav
        ref={navRef}
        className="home-trail__nav sticky top-0 z-50 flex h-[4.5rem] items-center"
        style={{ '--nav-veil': 0 } as React.CSSProperties}
      >
        <div className={`${TRAIL_RAIL} flex items-center justify-between gap-4`}>
          <Link
            to="/v2"
            aria-label="Kyle Stewart, home"
            className="inline-flex items-center transition-opacity hover:opacity-80"
          >
            <TrailKBadge />
          </Link>
          <a
            href={contactHref}
            className="inline-flex items-center whitespace-nowrap rounded-full border border-paper bg-transparent px-6 py-3 text-base font-medium leading-none tracking-[0.02em] text-paper transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]"
          >
            Contact me
          </a>
        </div>
      </nav>

      <header
        ref={heroRef}
        className="relative -mt-[4.5rem] h-[100svh] w-full overflow-hidden pt-[4.5rem]"
      >
        <div className="pointer-events-none absolute inset-0">
          <svg className="absolute h-0 w-0" aria-hidden="true" focusable="false">
            <defs>
              <filter
                id={HERO_DUOTONE_ID}
                x="0"
                y="0"
                width="100%"
                height="100%"
                colorInterpolationFilters="sRGB"
              >
                {/* Luma + contrast around midpoint (Figma Contrast / Midpoint). */}
                <feColorMatrix
                  type="matrix"
                  values={[
                    0.2126 * HERO_DUOTONE_CONTRAST,
                    0.7152 * HERO_DUOTONE_CONTRAST,
                    0.0722 * HERO_DUOTONE_CONTRAST,
                    0,
                    HERO_DUOTONE_MID - HERO_DUOTONE_MID * HERO_DUOTONE_CONTRAST,
                    0.2126 * HERO_DUOTONE_CONTRAST,
                    0.7152 * HERO_DUOTONE_CONTRAST,
                    0.0722 * HERO_DUOTONE_CONTRAST,
                    0,
                    HERO_DUOTONE_MID - HERO_DUOTONE_MID * HERO_DUOTONE_CONTRAST,
                    0.2126 * HERO_DUOTONE_CONTRAST,
                    0.7152 * HERO_DUOTONE_CONTRAST,
                    0.0722 * HERO_DUOTONE_CONTRAST,
                    0,
                    HERO_DUOTONE_MID - HERO_DUOTONE_MID * HERO_DUOTONE_CONTRAST,
                    0,
                    0,
                    0,
                    1,
                    0,
                  ].join(' ')}
                  result="toned"
                />
                {/* Map luma → shadow…highlight ramp. */}
                <feComponentTransfer in="toned" result="duo">
                  <feFuncR
                    type="table"
                    tableValues={`${HERO_SHADOW[0]} ${HERO_HIGHLIGHT[0]}`}
                  />
                  <feFuncG
                    type="table"
                    tableValues={`${HERO_SHADOW[1]} ${HERO_HIGHLIGHT[1]}`}
                  />
                  <feFuncB
                    type="table"
                    tableValues={`${HERO_SHADOW[2]} ${HERO_HIGHLIGHT[2]}`}
                  />
                </feComponentTransfer>
                {/* Mix 93% duotone with original. */}
                <feComposite
                  in="duo"
                  in2="SourceGraphic"
                  operator="arithmetic"
                  k1="0"
                  k2={HERO_DUOTONE_MIX}
                  k3={1 - HERO_DUOTONE_MIX}
                  k4="0"
                />
              </filter>
            </defs>
          </svg>
          <img
            src={HERO_IMAGE}
            alt="Kyle in a cap and sunglasses in front of a mountain lake"
            className="absolute inset-0 h-full w-full object-cover object-[center_18%]"
            style={{ filter: `url(#${HERO_DUOTONE_ID})` }}
          />
          {/* Documentary-style left vignette — denser behind the type block. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-ink/65 via-ink/28 to-transparent to-[48%]"
          />
        </div>

        <div className="relative z-10 flex h-full min-h-[calc(100svh-4.5rem)] flex-col justify-center pb-16 pt-8 md:absolute md:inset-0 md:min-h-0 md:block md:pb-0 md:pt-0">
          {/* Midway between the nav and the first card; left edge matches that card. */}
          <div className={`${TRAIL_RAIL} home-trail__hero-copy`}>
            <div className="relative max-w-[min(54rem,64vw)]">
              <h1 className="home-trail__hero-headline text-snow">
                <span className="block">Lead with</span>
                <span className="block">
                  the story
                  <span
                    ref={startRef}
                    aria-hidden="true"
                    data-departed="false"
                    className="relative z-[25] ml-[0.06em] inline-block size-[0.12em] box-border border-[0.02em] border-transparent bg-cobalt align-baseline data-[departed=true]:border-cobalt data-[departed=true]:bg-paper"
                  />
                </span>
              </h1>
              <p className="mt-5 max-w-[30rem] font-mono text-[clamp(1.25rem,2vw,1.5rem)] font-medium leading-[1.4] text-snow/80 text-pretty md:mt-6">
                Let&apos;s guide people with a narrative,
                making the path forward clear.
              </p>
              {/* Bend under the copy so the lead-in clears the supporting line. */}
              <span
                ref={bendRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-[42%] top-[calc(100%+0.85rem)] size-0"
              />
            </div>
          </div>
        </div>

        <EdgeStroke
          ref={heroEdgeRef}
          fill={heroFill}
          origin={heroOrigin}
          className="bottom-0"
        />
      </header>

      <section className="relative z-10 overflow-visible bg-cobalt-wash" aria-label="Work">
        <Trail edges={edges} />
      </section>

      <footer ref={footerRef} className="relative z-0 overflow-visible bg-cobalt py-16 text-paper">
        <EdgeStroke fill={footerFill} origin={footerOrigin} className="top-0" />
        <div className={`${TRAIL_RAIL} flex flex-col gap-10`}>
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
      <g stroke="#2F48D8" strokeWidth="2.625" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M15.8 10.8v18.3" />
        <path d="M26.3 13.6l-10.5 8.7" />
        <path d="M17.3 21l8.5 7.8" />
      </g>
    </svg>
  );
}
