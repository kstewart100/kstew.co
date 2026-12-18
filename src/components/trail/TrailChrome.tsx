import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'framer-motion';

import { ContactButton } from '../ContactButton';
import { K_GLYPH_COBALT_URI, K_GLYPH_RECT } from './kGlyph';
import { TRIP_LABEL_CLASS } from './trips';
import { useScrollTick } from './useScrollTick';

export const EMAIL = 'hello@kstew.co';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/kstewart100/';
export const TRAIL_NAV_HEIGHT = 72; // 4.5rem
export const TRAIL_EASE = 'cubic-bezier(0.23,1,0.32,1)';

/** Same max width as the trail artboard. */
export const TRAIL_RAIL = 'home-trail__rail mx-auto w-full max-w-[1920px]';

/** Matches TrailCard / map-key rail: opacity-only, 300ms. */
const KEY_FADE = {
  duration: 0.3,
  ease: [0.23, 1, 0.32, 1] as const,
};
const KEY_FADE_CSS =
  'transition-[color,background-color,border-color,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]';

const TRAIL_CONTACT_OUTLINE =
  'inline-flex items-center whitespace-nowrap rounded-full border border-paper bg-transparent px-6 py-3 text-base font-medium leading-none tracking-[0.02em] text-paper transition-[transform,background-color,color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-paper hover:bg-paper hover:text-ink active:scale-[0.97]';

const TRAIL_CONTACT_FILLED =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-paper px-5 py-2.5 text-sm font-medium leading-[1.3] text-ink transition-[transform,opacity,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]';

/** Paper footer: cobalt fill so the CTA stays high-contrast after the tip hit. */
const TRAIL_CONTACT_FILLED_ON_PAPER =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-cobalt px-5 py-2.5 text-sm font-medium leading-[1.3] text-paper transition-[transform,opacity,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]';

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function TrailKBadge({
  className = 'h-9 w-9',
  /** 4px cobalt ring on the intro coin. Off in the header. */
  ring = false,
}: {
  className?: string;
  ring?: boolean;
}) {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 40 40"
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="16.67"
        fill="#F4EFE6"
        stroke={ring ? '#2F48D8' : undefined}
        strokeWidth={ring ? 4 : undefined}
        vectorEffect={ring ? 'non-scaling-stroke' : undefined}
      />
      <image href={K_GLYPH_COBALT_URI} {...K_GLYPH_RECT} />
    </svg>
  );
}

type PillButtonProps = {
  href: string;
  children: React.ReactNode;
  variant?: 'filled' | 'outline';
  /** Flip outline/fill for the paper (tip-hit) footer state. */
  onPaper?: boolean;
  className?: string;
  external?: boolean;
};

export function PillButton({
  href,
  children,
  variant = 'filled',
  onPaper = false,
  className = '',
  external = false,
}: PillButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-medium leading-[1.3] transition-[transform,opacity,background-color,color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]';
  const tone =
    variant === 'filled'
      ? onPaper
        ? 'bg-cobalt text-paper hover:opacity-90'
        : 'bg-paper text-ink hover:opacity-90'
      : onPaper
        ? 'border-[1.5px] border-cobalt text-cobalt hover:bg-cobalt/10'
        : 'border-[1.5px] border-paper text-paper hover:bg-paper/10';

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={`${base} ${tone} ${className}`.trim()}
      >
        {children}
      </a>
    );
  }

  return (
    <a href={href} className={`${base} ${tone} ${className}`.trim()}>
      {children}
    </a>
  );
}

type TrailNavProps = {
  /** Element used to drive the sticky cobalt veil (hero or title band). */
  veilTargetRef?: React.RefObject<HTMLElement | null>;
  homeTo?: string;
  className?: string;
};

/**
 * Sticky cobalt nav shared by the trail homepage and case studies.
 * When `veilTargetRef` is set, `--nav-veil` ramps from 0 → 1 as that block
 * scrolls under the nav (same behavior as HomeTrail).
 */
export function TrailNav({
  veilTargetRef,
  homeTo = '/',
  className = '',
}: TrailNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const fallbackVeilRef = useRef<HTMLElement>(null);

  // Without a veil target, keep the bar solid cobalt (case studies, etc.).
  useEffect(() => {
    if (veilTargetRef || !navRef.current) return;
    navRef.current.style.setProperty('--nav-veil', '1');
  }, [veilTargetRef]);

  useScrollTick(veilTargetRef ?? fallbackVeilRef, (viewportTop) => {
    const target = veilTargetRef?.current;
    const nav = navRef.current;
    if (!target || !nav) return;

    const headerOffset = nav.getBoundingClientRect().height || TRAIL_NAV_HEIGHT;
    const rect = target.getBoundingClientRect();
    const navBottom = viewportTop + headerOffset;
    const range = Math.max(1, rect.height - headerOffset);
    const progress = clamp01(1 - (rect.bottom - navBottom) / range);

    nav.style.setProperty('--nav-veil', String(progress));
  });

  return (
    <nav
      ref={navRef}
      className={`home-trail__nav sticky top-0 z-50 flex h-[4.5rem] items-center ${className}`.trim()}
      style={{ '--nav-veil': 0 } as React.CSSProperties}
    >
      <div className={`${TRAIL_RAIL} grid grid-cols-2 items-center gap-4 lg:grid-cols-[1fr_auto_1fr]`}>
        <Link
          to={homeTo}
          aria-label="Kyle Stewart, home"
          data-intro-k-target
          className="inline-flex items-center justify-self-start hover:opacity-80"
        >
          <TrailKBadge />
        </Link>
        <p
          data-intro-title-target
          className="hidden whitespace-nowrap font-heading text-base font-medium leading-[1.3] tracking-[-0.01em] text-paper lg:block"
        >
          <span data-intro-name-target className="inline-block">
            Kyle Stewart
          </span>{' '}
          <span
            data-intro-sep-target
            aria-hidden="true"
            className="mx-1.5 inline-block opacity-55"
          >
            |
          </span>{' '}
          <span data-intro-role-target className="inline-block">
            Senior Content Designer
          </span>
        </p>
        <div className="justify-self-end">
          <ContactButton
            email={EMAIL}
            variant="trail"
            triggerClassName={TRAIL_CONTACT_OUTLINE}
          />
        </div>
      </div>
    </nav>
  );
}

type TrailFooterProps = {
  className?: string;
  children?: React.ReactNode;
  /**
   * Tip fill from the trail (homepage). Same binary latch + opacity fade as
   * TrailCard: cobalt rest → paper once the point hits the footer. Omit on
   * case studies / 404 so the footer stays cobalt.
   */
  fill?: MotionValue<number>;
};

/** Cobalt “Let’s get out there.” footer shared by the trail homepage and case studies. */
export const TrailFooter = React.forwardRef<HTMLElement, TrailFooterProps>(
  function TrailFooter({ className = '', children, fill }, ref) {
    const reduceMotion = useReducedMotion();
    const fallbackFill = useMotionValue(0);
    const paperOpacity = useMotionValue(0);
    const [awakened, setAwakened] = useState(false);

    // Binary latch like TrailCard — any tip progress into the footer flips paper on.
    const scrollLatch = useTransform(fill ?? fallbackFill, (f): number =>
      f > 0 ? 1 : 0,
    );

    useEffect(() => {
      if (!fill) {
        paperOpacity.set(0);
        setAwakened(false);
        return;
      }
      const on = scrollLatch.get() > 0;
      paperOpacity.set(on ? 1 : 0);
      setAwakened(on);
    }, [fill, scrollLatch, paperOpacity]);

    useMotionValueEvent(scrollLatch, 'change', (v) => {
      if (!fill) return;
      const on = v > 0;
      const target = on ? 1 : 0;
      const transition = reduceMotion ? { duration: 0 } : KEY_FADE;
      void animate(paperOpacity, target, transition);
      setAwakened(on);
    });

    return (
      <footer
        ref={ref}
        data-awakened={awakened ? 'true' : 'false'}
        className={`relative z-0 overflow-visible bg-cobalt py-16 text-paper ${className}`.trim()}
      >
        {/* Paper wash — same opacity handoff as TrailCard’s fill overlay. */}
        {fill ? (
          <motion.div
            aria-hidden="true"
            style={{ opacity: paperOpacity }}
            className="pointer-events-none absolute inset-0 z-0 bg-paper"
          />
        ) : null}
        {/* Edge stroke stays a direct child so `top-0` still meets the footer seam. */}
        {children}
        {/* Cobalt top stroke — same weight/fade as the card outline once the tip hits. */}
        {fill ? (
          <motion.div
            aria-hidden="true"
            style={{ opacity: paperOpacity }}
            className="home-trail__edge-stroke pointer-events-none absolute inset-x-0 top-0 z-30 bg-cobalt"
          />
        ) : null}
        <div
          className={`relative z-10 ${TRAIL_RAIL} flex flex-col items-start gap-10 ${KEY_FADE_CSS} ${
            awakened ? 'text-cobalt' : 'text-paper'
          }`}
        >
          {/* Same optical left hang as `.home-trail__hero-type` so L stems share an edge. */}
          <div className="home-trail__footer-content flex w-full flex-col items-start gap-10">
            <h2 className="font-heading text-[clamp(40px,5vw,72px)] font-semibold leading-[0.95] tracking-[-0.04em]">
              Let&apos;s get out there.
            </h2>
            <div className="flex flex-wrap gap-3">
              <ContactButton
                email={EMAIL}
                variant="trail"
                triggerClassName={
                  awakened ? TRAIL_CONTACT_FILLED_ON_PAPER : TRAIL_CONTACT_FILLED
                }
              />
              <PillButton
                href={LINKEDIN_URL}
                variant="outline"
                onPaper={awakened}
                external
              >
                LinkedIn
                <svg
                  width="14"
                  height="14"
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
              </PillButton>
            </div>
            <div
              className={`h-px w-full ${KEY_FADE_CSS} ${
                awakened ? 'bg-cobalt/20' : 'bg-paper/20'
              }`}
            />
            <div className="flex max-w-[576px] flex-col items-start gap-4">
              <p className={TRIP_LABEL_CLASS}>
                Made with care across California, New Zealand, and many other places
                with support from excellent friends.
              </p>
              <p className="font-mono text-sm leading-[1.05] opacity-75">
                © Kyle Stewart 2026 · All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>
    );
  },
);
