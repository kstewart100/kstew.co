import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion, useMotionValue, type MotionValue } from 'framer-motion';

import { TRAIL_CARDS } from '../components/trail/cards';
import {
  FirstLoadIntro,
  shouldDeferTrailForIntro,
} from '../components/trail/FirstLoadIntro';
import { EDGE_STROKE_H_CSS } from '../components/trail/cardOutline';
import { ARTBOARD_W, TRAIL_CROP_Y_MIN } from '../components/trail/pathData';
import { Trail, type Edges } from '../components/trail/Trail';
import { TrailFooter, TrailNav, TRAIL_RAIL } from '../components/trail/TrailChrome';
import { TrailScrollSpy } from '../components/trail/TrailScrollSpy';

const HERO_IMAGE = '/images/hero-trail.jpg?v=3';

/** Left pad matches the first card’s edge. */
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

/** Trail homepage — served at `/`. */
export function HomeTrail() {
  const mainRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const heroEdgeRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLSpanElement>(null);
  /** Anchor below the supporting line — lead-in bends under the copy, not through it. */
  const bendRef = useRef<HTMLSpanElement>(null);
  const heroFill = useMotionValue(0);
  const heroOrigin = useMotionValue(0.34);
  const footerFill = useMotionValue(0);
  const footerOrigin = useMotionValue(0.742);
  /**
   * Mount Trail under the curtain after typing (not during — that stalls glyphs
   * on both mobile and desktop). Mobile lift also waits on contentReady so topo
   * + tip are painted underneath.
   */
  const [mobileIntro] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 767px)').matches,
  );
  const [deferTrail] = useState(() => shouldDeferTrailForIntro());
  const [mountTrail, setMountTrail] = useState(() => !deferTrail);
  const [contentReady, setContentReady] = useState(
    () => !deferTrail || !mobileIntro,
  );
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

  const requestTrail = useCallback(() => {
    setMountTrail(true);
  }, []);

  // Wait until tip + topo exist. Measured ~3.2s after mount; overlapping that with
  // typing (~1.85s) + read hold (1.6s) means the curtain can lift on the settle.
  useLayoutEffect(() => {
    if (!mountTrail || contentReady) return undefined;
    let cancelled = false;
    let raf = 0;

    const markReady = () => {
      if (cancelled) return;
      cancelled = true;
      // flushSync so the intro sees contentReady on the same turn tip/topo appear.
      flushSync(() => setContentReady(true));
    };

    const poll = () => {
      if (cancelled) return;
      const tip = document.querySelector('[data-trail-tip]');
      const topo = document.querySelector<HTMLImageElement>('[data-trail-topo]');
      const tipOk = Boolean(tip && tip.getBoundingClientRect().width > 0);
      const topoOk = !topo || topo.complete;
      if (tipOk && topoOk) {
        markReady();
        return;
      }
      raf = window.requestAnimationFrame(poll);
    };

    raf = window.requestAnimationFrame(poll);
    const failsafe = window.setTimeout(markReady, 10000);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(failsafe);
    };
  }, [mountTrail, contentReady]);

  return (
    <main
      ref={mainRef}
      className="home-trail relative min-w-0 bg-paper font-sans text-ink antialiased"
      style={
        {
          '--trail-inline': TRAIL_INLINE_PAD,
          '--hero-copy-top': HERO_COPY_TOP,
          '--trail-edge-stroke': EDGE_STROKE_H_CSS,
        } as React.CSSProperties
      }
    >
      <FirstLoadIntro
        contentReady={contentReady}
        onRequestContent={deferTrail ? requestTrail : undefined}
      />
      <TrailScrollSpy rootRef={mainRef} />
      <TrailNav veilTargetRef={heroRef} />

      {/* Photo + vignette stay under the trail lead-in (section z-10). */}
      <header
        ref={heroRef}
        className="relative z-0 -mt-[4.5rem] h-[100svh] w-full overflow-hidden pt-[4.5rem]"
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

        <EdgeStroke
          ref={heroEdgeRef}
          fill={heroFill}
          origin={heroOrigin}
          className="bottom-0 bg-mist/60"
        />
      </header>

      {/*
        Sibling above the trail section so the lead-in path can cross the photo
        without painting over the type. Below sticky nav (z-50).
      */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[100svh]">
        <div className="relative flex h-full min-h-[calc(100svh-4.5rem)] flex-col justify-center pb-16 pt-[calc(4.5rem+2rem)] md:block md:min-h-0 md:pb-0 md:pt-[4.5rem]">
          {/* Midway between the nav and the first card; left edge matches that card. */}
          <div className={`${TRAIL_RAIL} home-trail__hero-copy`}>
            {/* Optical hang: L stem (not glyph box) shares the logo / first-card edge. */}
            <div className="home-trail__hero-type relative max-w-full md:max-w-[min(54rem,64vw)]">
              <h1 className="home-trail__hero-headline font-hero text-snow">
                <span className="block whitespace-nowrap">Let&apos;s make</span>
                <span className="block whitespace-nowrap home-trail__hero-headline-line2">
                  paths clear
                  <span
                    ref={startRef}
                    aria-hidden="true"
                    data-departed="false"
                    className="home-trail__hero-period relative ml-[0.06em] inline-block bg-snow align-baseline data-[departed=true]:bg-paper"
                  />
                </span>
              </h1>
              <p className="home-trail__hero-subcopy mt-5 max-w-[52rem] font-mono font-medium text-snow text-balance md:mt-6">
                For 10+ years, I&apos;ve worked with teams of every size to turn
                complex problems into stories that help people take their next
                step.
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
      </div>

      <section className="relative z-10 overflow-visible bg-cobalt-wash" aria-label="Work">
        {mountTrail ? (
          <Trail edges={edges} />
        ) : (
          <div className="min-h-[100svh]" aria-hidden="true" />
        )}
      </section>

      <TrailFooter ref={footerRef} fill={footerFill}>
        <EdgeStroke fill={footerFill} origin={footerOrigin} className="top-0" />
      </TrailFooter>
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
      className={`home-trail__edge-stroke pointer-events-none absolute inset-x-0 z-20 ${className}`}
    >
      <motion.div style={{ scaleX: fill, originX: origin }} className="h-full w-full bg-cobalt" />
    </div>
  );
});

