import React, { useEffect, useState } from 'react';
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

import { CompanyWordmark } from '../CompanyWordmark';
import type { TrailCardData } from './cards';
import { CARD_BORDER, useCardOutline } from './cardOutline';
import { SectionIcon, sectionIdForCard } from './sectionIcons';
import { TRAIL_ICON_PX } from './TripIcon';

/** Soft elev: blur = 2× Y; opacity softens as the surface rises. */
const ELEV_SHADOW = 'shadow-[0px_8px_16px_rgba(19,27,61,0.12)]';
/**
 * Hover steps one elev level. Translate snaps (no transform transition) so text
 * never re-rasters through fractional pixels; shadow eases for the soft lift.
 */
const ELEV_SHADOW_HOVER =
  'hover:-translate-y-0.5 hover:shadow-[0px_14px_28px_rgba(19,27,61,0.18)] transition-[box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]';

/** Same ease + settle as trip placards (story-point cards on the spine). */
const PLACARD_EASE = [0.23, 1, 0.32, 1] as const;
const FILL_FADE_IN = { duration: 0.9, ease: PLACARD_EASE };
const FILL_FADE_OUT = { duration: 0.75, ease: PLACARD_EASE };

/**
 * A card beside the Milford spine. Starts cobalt; a paper copy sits over it.
 * Fill is binary (tip / hover / focus → paper + outline), with a placard-matched
 * opacity + scale settle instead of a hard cut. No directional wipe or scrub.
 *
 * Type and padding use container query units so they scale with the artboard-sized box
 * (675×375 in Figma) instead of overflowing at narrower viewports.
 */
export function TrailCard({ card, fill }: { card: TrailCardData; fill: MotionValue<number> }) {
  const [active, setActive] = useState(false);
  const [fineHover, setFineHover] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true,
  );
  const hoverBoost = useMotionValue(0);
  const overlayOpacity = useMotionValue(0);
  const overlayScale = useMotionValue(0.985);
  const outlineOpacity = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const { ref: outlineRef, halves: border } = useCardOutline();

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFineHover(mq.matches);
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    // Touch / coarse pointers: hover can’t teach the wake; leave scroll fill alone.
    if (!fineHover) {
      hoverBoost.set(0);
      return;
    }
    hoverBoost.set(active ? 1 : 0);
  }, [active, fineHover, hoverBoost]);

  // Scroll + hover latch all-or-nothing; opacity eases the visible handoff.
  const scrollLatch = useTransform(fill, (f): number => (f > 0 ? 1 : 0));
  const visualFill = useTransform(
    [scrollLatch, hoverBoost],
    ([scroll, hover]: number[]) => Math.max(scroll, hover),
  );

  useEffect(() => {
    const on = visualFill.get() > 0;
    overlayOpacity.set(on ? 1 : 0);
    overlayScale.set(on ? 1 : 0.985);
    outlineOpacity.set(on ? 1 : 0);
  }, [visualFill, overlayOpacity, overlayScale, outlineOpacity]);

  useMotionValueEvent(visualFill, 'change', (v) => {
    const on = v > 0;
    const transition = reduceMotion
      ? { duration: 0 }
      : on
        ? FILL_FADE_IN
        : FILL_FADE_OUT;
    void animate(overlayOpacity, on ? 1 : 0, transition);
    void animate(overlayScale, on ? 1 : 0.985, transition);
    void animate(outlineOpacity, on ? 1 : 0, transition);
  });

  const isAbout = card.kind === 'about';

  const wakeProps = {
    onMouseEnter: () => setActive(true),
    onMouseLeave: () => setActive(false),
    onFocus: () => setActive(true),
    onBlur: () => setActive(false),
  };

  const layers = (
    <>
      {/* Transparent CSS border keeps layout; the SVG hike stroke is the only outline. */}
      <div className={`${BASE} border-transparent bg-cobalt text-paper`}>
        <CardContent card={card} inverted={false} />
      </div>
      <motion.div
        aria-hidden="true"
        style={{ opacity: overlayOpacity, scale: overlayScale }}
        className={`${BASE} pointer-events-none absolute inset-0 origin-center border-transparent bg-paper text-cobalt`}
      >
        <CardContent card={card} inverted />
      </motion.div>
      <motion.svg
        ref={outlineRef}
        aria-hidden="true"
        style={{ opacity: outlineOpacity }}
        className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible text-cobalt transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          isAbout
            ? ''
            : 'group-hover:text-cobalt-bright group-focus-visible:text-cobalt-bright'
        }`}
        fill="none"
      >
        {(border ? [border.left, border.right] : []).map((d, i) => (
          <path
            key={i}
            d={d}
            stroke="currentColor"
            strokeWidth={CARD_BORDER + 1}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </motion.svg>
    </>
  );

  // min-h-full + flex-1: desktop fills the artboard floor; mobile sizes to copy.
  // Never pair flex-1 with overflow-hidden on the fill layer — that zeros min-height
  // and collapses every card to the same short box (title into icon/CTA).
  // About is static copy (no link) — skip lift + wake hover; scroll fill still applies.
  const shellClass = `group [container-type:inline-size] relative flex min-h-full w-full flex-1 flex-col rounded-[3.11cqi] ${ELEV_SHADOW} ${
    isAbout ? '' : ELEV_SHADOW_HOVER
  } outline-none focus-visible:ring-4 focus-visible:ring-mist focus-visible:ring-offset-4 focus-visible:ring-offset-paper`;

  if (isAbout || !card.href) {
    return (
      <div className={shellClass} {...(isAbout ? {} : wakeProps)}>
        {layers}
      </div>
    );
  }

  const isExternal = /^https?:\/\//.test(card.href);

  if (isExternal) {
    return (
      <a
        href={card.href}
        className={shellClass}
        target="_blank"
        rel="noopener noreferrer"
        {...wakeProps}
      >
        {layers}
      </a>
    );
  }

  return (
    <Link to={card.href} className={shellClass} {...wakeProps}>
      {layers}
    </Link>
  );
}

/**
 * Outer padding ≥ inner gap (both 6cqi). Logo + title (or about body) stay top;
 * section icon sits on the bottom edge — above the CTA when there is one.
 * Radius 21/675 ≈ 3.11cqi. Border stays 4px like Figma.
 */
const BASE =
  'flex min-h-full w-full flex-col justify-between gap-[6cqi] overflow-hidden rounded-[3.11cqi] border-[4px] p-[6cqi]';

function CardContent({ card, inverted }: { card: TrailCardData; inverted: boolean }) {
  // Fill overlay is aria-hidden; keep it non-semantic so headings aren't duplicated.
  const Title = inverted ? 'p' : 'h2';
  const section = sectionIdForCard(card);

  if (card.kind === 'about') {
    // 2.67cqi = 18px at 675 — keep the icon in artboard units so it doesn’t eat the bottom gap.
    return (
      <div className="flex flex-col gap-[2.4cqi]">
        <SectionIcon
          section={section}
          className="size-[2.67cqi]"
          size={TRAIL_ICON_PX}
          stroke={1.75}
        />
        <p className="text-[length:max(1rem,5.1cqi)] font-normal leading-[1.45]">
          {card.body}
        </p>
      </div>
    );
  }

  // Case studies inherit ExploreCard’s CTA; side/community keep their own labels.
  const linkLabel = card.linkLabel ?? (card.href ? 'Read case study' : undefined);

  return (
    <>
      <div className="flex flex-col gap-[2.4cqi]">
        <Wordmark kind={card.logo} />
        <Title className="text-[length:max(1.4rem,6.4cqi)] font-semibold leading-[1.1] tracking-[-0.025em]">
          {card.title}
        </Title>
      </div>
      <div className="flex flex-col items-start gap-[1.6cqi]">
        <SectionIcon
          section={section}
          className="size-[18px]"
          size={TRAIL_ICON_PX}
          stroke={1.75}
        />
        {linkLabel ? (
          <p
            className={`shrink-0 text-[length:max(1rem,4cqi)] font-medium leading-[1.35] ${
              inverted ? 'text-cobalt' : 'text-paper'
            }`}
          >
            {linkLabel}{' '}
            <span className="inline-block transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1">
              →
            </span>
          </p>
        ) : null}
      </div>
    </>
  );
}

/** Brand mark — SVG currentColor, readable under the title’s weight. */
const BRAND_MARK_H = 'h-[4.2cqi] w-auto shrink-0 self-start';

function Wordmark({ kind }: { kind?: TrailCardData['logo'] }) {
  if (kind === 'intuit') {
    return <CompanyWordmark name="Intuit" className={`${BRAND_MARK_H} aspect-[219/44]`} />;
  }
  if (kind === 'side') {
    return (
      <span className="text-[length:max(0.9375rem,3.8cqi)] font-semibold leading-none tracking-[-0.01em]">
        Side projects
      </span>
    );
  }
  if (kind === 'community') {
    return (
      <span className="text-[length:max(0.9375rem,3.8cqi)] font-semibold leading-none tracking-[-0.01em]">
        Community
      </span>
    );
  }
  if (kind === 'google') {
    return <CompanyWordmark name="Google" className={`${BRAND_MARK_H} aspect-[183/60]`} />;
  }
  return null;
}
