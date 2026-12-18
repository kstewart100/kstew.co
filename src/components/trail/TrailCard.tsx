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
import { useCardOutline } from './cardOutline';
import { SectionIcon, sectionIdForCard } from './sectionIcons';
import { TRAIL_ICON_PX } from './TripIcon';

/** Soft elev on the paper fill only — cobalt rest state stays flat (no drop shadow). */
const ELEV_SHADOW = 'shadow-[0px_8px_16px_rgba(19,27,61,0.12)]';
/**
 * Hover steps one elev level once filled. Translate snaps (no transform
 * transition) so text never re-rasters; shell eases the shadow.
 */
const ELEV_SHADOW_HOVER =
  'hover:-translate-y-0.5 hover:shadow-[0px_14px_28px_rgba(19,27,61,0.18)]';

/** Matches the map-key rail: opacity-only, 300ms, same ease. */
const KEY_FADE = {
  duration: 0.3,
  ease: [0.23, 1, 0.32, 1] as const,
};
const KEY_FADE_CSS =
  'transition-[box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]';

/**
 * A card beside the Milford spine. Starts cobalt; a paper copy sits over it.
 * Fill is binary (tip / hover / focus → paper + outline), with a map-key-matched
 * opacity fade instead of a hard cut. No directional wipe or scrub.
 *
 * Type and padding use container query units so they scale with the artboard-sized box
 * (675×375 in Figma) instead of overflowing at narrower viewports.
 *
 * `matchArtboard` — desktop map only. Scales the outline to artboard units so it
 * matches the hike stroke; omit on mobile where both stay at 6 CSS px.
 */
export function TrailCard({
  card,
  fill,
  matchArtboard = false,
}: {
  card: TrailCardData;
  fill: MotionValue<number>;
  matchArtboard?: boolean;
}) {
  const [active, setActive] = useState(false);
  const [fineHover, setFineHover] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true,
  );
  const hoverBoost = useMotionValue(0);
  const overlayOpacity = useMotionValue(0);
  const outlineOpacity = useMotionValue(0);
  const [elevated, setElevated] = useState(false);
  const reduceMotion = useReducedMotion();
  const { ref: outlineRef, halves: border, stroke } = useCardOutline(
    matchArtboard ? { artboardWidth: card.width } : undefined,
  );
  const borderStyle = { borderWidth: stroke };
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
    const target = on ? 1 : 0;
    overlayOpacity.set(target);
    outlineOpacity.set(target);
    setElevated(on);
  }, [visualFill, overlayOpacity, outlineOpacity]);

  useMotionValueEvent(visualFill, 'change', (v) => {
    const on = v > 0;
    const target = on ? 1 : 0;
    const transition = reduceMotion ? { duration: 0 } : KEY_FADE;
    void animate(overlayOpacity, target, transition);
    void animate(outlineOpacity, target, transition);
    setElevated(on);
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
      {/* Transparent CSS border keeps layout; the SVG stroke is the only outline. */}
      <div
        className={`${BASE} border-transparent bg-cobalt text-paper`}
        style={borderStyle}
      >
        <CardContent card={card} inverted={false} />
      </div>
      <motion.div
        aria-hidden="true"
        style={{ opacity: overlayOpacity, ...borderStyle }}
        className={`${BASE} pointer-events-none absolute inset-0 border-transparent bg-paper text-cobalt`}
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
            strokeWidth={stroke}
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
  const shellClass = `group [container-type:inline-size] relative flex min-h-full w-full flex-1 flex-col rounded-[3.11cqi] ${KEY_FADE_CSS} ${
    elevated ? ELEV_SHADOW : 'shadow-none'
  } ${
    isAbout || !elevated ? '' : ELEV_SHADOW_HOVER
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
 * Radius 21/675 ≈ 3.11cqi. Border width is set inline to match the hike stroke.
 */
const BASE =
  'flex min-h-full w-full flex-col justify-between gap-[6cqi] overflow-hidden rounded-[3.11cqi] border-solid p-[6cqi]';
function CardContent({ card, inverted }: { card: TrailCardData; inverted: boolean }) {
  // Fill overlay is aria-hidden; keep it non-semantic so headings aren't duplicated.
  const Title = inverted ? 'p' : 'h2';
  const section = sectionIdForCard(card);

  if (card.kind === 'about') {
    // Same 18px glyph as the scrollspy — don’t scale with cqi or it reads smaller than the rail.
    return (
      <div className="flex flex-col gap-[2.4cqi]">
        <SectionIcon
          section={section}
          className="size-[18px]"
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
        <Title className="font-heading text-[length:max(1.4rem,6.4cqi)] font-semibold leading-[1.1] tracking-[-0.025em]">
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
