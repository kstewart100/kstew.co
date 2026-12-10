import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { ContactButton } from '../ContactButton';
import { TRIP_LABEL_CLASS } from './trips';
import { useScrollTick } from './useScrollTick';

export const EMAIL = 'hello@kstew.co';
export const LINKEDIN_URL = 'https://linkedin.com/in/kylestewart100';
export const TRAIL_NAV_HEIGHT = 72; // 4.5rem
export const TRAIL_EASE = 'cubic-bezier(0.23,1,0.32,1)';

/** Same max width as the trail artboard. */
export const TRAIL_RAIL = 'home-trail__rail mx-auto w-full max-w-[1920px]';

const TRAIL_CONTACT_OUTLINE =
  'inline-flex items-center whitespace-nowrap rounded-full border border-paper bg-transparent px-6 py-3 text-base font-medium leading-none tracking-[0.02em] text-paper transition-[transform,background-color,color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-paper hover:bg-paper hover:text-ink active:scale-[0.97]';

const TRAIL_CONTACT_FILLED =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-paper px-7 py-3.5 text-base font-medium leading-[1.3] text-ink transition-[transform,opacity,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]';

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
      <g
        stroke="#2F48D8"
        strokeWidth="2.625"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M15.8 10.8v18.3" />
        <path d="M26.3 13.6l-10.5 8.7" />
        <path d="M17.3 21l8.5 7.8" />
      </g>
    </svg>
  );
}

type PillButtonProps = {
  href: string;
  children: React.ReactNode;
  variant?: 'filled' | 'outline';
  className?: string;
  external?: boolean;
};

export function PillButton({
  href,
  children,
  variant = 'filled',
  className = '',
  external = false,
}: PillButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 py-3.5 text-base font-medium leading-[1.3] transition-[transform,opacity,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]';
  const tone =
    variant === 'filled'
      ? 'bg-paper text-ink hover:opacity-90'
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
      <div className={`${TRAIL_RAIL} flex items-center justify-between gap-4`}>
        <Link
          to={homeTo}
          aria-label="Kyle Stewart, home"
          data-intro-k-target
          className="inline-flex items-center hover:opacity-80"
        >
          <TrailKBadge />
        </Link>
        <ContactButton
          email={EMAIL}
          variant="trail"
          triggerClassName={TRAIL_CONTACT_OUTLINE}
        />
      </div>
    </nav>
  );
}

type TrailFooterProps = {
  className?: string;
  children?: React.ReactNode;
};

/** Cobalt “Let’s talk.” footer shared by the trail homepage and case studies. */
export const TrailFooter = React.forwardRef<HTMLElement, TrailFooterProps>(
  function TrailFooter({ className = '', children }, ref) {
    return (
      <footer
        ref={ref}
        className={`relative z-0 overflow-visible bg-cobalt py-16 text-paper ${className}`.trim()}
      >
        {children}
        <div className={`${TRAIL_RAIL} flex flex-col items-start gap-10`}>
          {/* Same optical left hang as `.home-trail__hero-type` so L stems share an edge. */}
          <div className="home-trail__footer-content flex w-full flex-col items-start gap-10">
            <h2 className="text-[clamp(64px,8vw,120px)] font-semibold leading-[0.95] tracking-[-0.04em]">
              Let&apos;s talk.
            </h2>
            <div className="flex flex-wrap gap-4">
              <ContactButton
                email={EMAIL}
                variant="trail"
                triggerClassName={TRAIL_CONTACT_FILLED}
              />
              <PillButton href={LINKEDIN_URL} variant="outline" external>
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
              </PillButton>
            </div>
            <div className="h-px w-full bg-paper/20" />
            <div className="flex max-w-[576px] flex-col items-start gap-4">
              <div className="flex items-center gap-4">
                <img
                  src="/images/k-badge-reversed.svg"
                  alt=""
                  width={40}
                  height={40}
                  className="h-10 w-10 shrink-0 opacity-75"
                  decoding="async"
                />
                <p className={TRIP_LABEL_CLASS}>
                  Made with care across California, New Zealand, and many other places
                  with support from excellent friends.
                </p>
              </div>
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
