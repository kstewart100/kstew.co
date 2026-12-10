import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'framer-motion';

import type { TrailCardData } from './cards';
import { SectionIcon, sectionIdForCard } from './sectionIcons';
import { TRAIL_ICON_PX } from './TripIcon';

/** Design-size card (artboard units) — SVG path scales with the laid-out box. */
const CARD_W = 675;
const CARD_H = 375;
const CORNER_R = 21;
const BORDER = 4;

/** Cobalt outline halves: top midpoint → left/right → meet at bottom midpoint. */
const { left: BORDER_LEFT, right: BORDER_RIGHT } = cardBorderHalves();
/** Path-length fractions keyed to fill Y so stroke tips stay level with the fill. */
const BORDER_SEGMENTS = borderHalfSegments();

/** Soft elev: blur = 2× Y; opacity softens as the surface rises. */
const ELEV_SHADOW = 'shadow-[0px_8px_16px_rgba(19,27,61,0.12)]';
/**
 * Hover steps one elev level. Translate snaps (no transform transition) so text
 * never re-rasters through fractional pixels; shadow eases for the soft lift.
 */
const ELEV_SHADOW_HOVER =
  'hover:-translate-y-0.5 hover:shadow-[0px_14px_28px_rgba(19,27,61,0.18)] transition-[box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]';

const WAKE_EASE = [0.23, 1, 0.32, 1] as const;

/**
 * A card beside the Milford spine. Starts cobalt; a paper copy sits over it, clipped from
 * the bottom. Scroll fill is binary: once the tip kisses the card it snaps to paper + full
 * outline; scroll back above the card and it empties. No partial scrub states.
 *
 * Hover/focus wakes any card to paper + blue outline (same language as ExploreCard) with a
 * short splash ease, without undoing a scroll-driven fill once the tip has already passed.
 *
 * Type and padding use container query units so they scale with the artboard-sized box
 * (675×375 in Figma) instead of overflowing at narrower viewports.
 */
export function TrailCard({ card, fill }: { card: TrailCardData; fill: MotionValue<number> }) {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(false);
  const [fineHover, setFineHover] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true,
  );
  const hoverBoost = useMotionValue(0);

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
    const controls = animate(hoverBoost, active ? 1 : 0, {
      duration: reduceMotion ? 0 : active ? 0.55 : 0.4,
      ease: WAKE_EASE,
    });
    return () => controls.stop();
  }, [active, fineHover, hoverBoost, reduceMotion]);

  // Scroll is all-or-nothing: tip on the card → full paper; tip above → empty.
  // Hover still eases through splashFill so the wake reads on pointer enter/leave.
  const scrollLatch = useTransform(fill, (f): number => (f > 0 ? 1 : 0));
  const visualFill = useTransform(
    [scrollLatch, hoverBoost],
    ([scroll, hover]: number[]) => Math.max(scroll, hover),
  );
  const clipPath = useTransform(visualFill, (f) => {
    const v = splashFill(f);
    return `inset(0 0 ${(1 - v) * 100}% 0)`;
  });
  const strokeOffset = useTransform(visualFill, (f) => 1 - borderProgressForFill(f));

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
        style={{ clipPath }}
        className={`${BASE} absolute inset-0 border-transparent bg-paper text-cobalt`}
      >
        <CardContent card={card} inverted />
      </motion.div>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-cobalt transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:text-cobalt-bright group-focus-visible:text-cobalt-bright"
        viewBox={`0 0 ${CARD_W} ${CARD_H}`}
        fill="none"
      >
        {[BORDER_LEFT, BORDER_RIGHT].map((d) => (
          <motion.path
            key={d}
            d={d}
            stroke="currentColor"
            strokeWidth={BORDER + 1}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            style={{ strokeDashoffset: strokeOffset }}
          />
        ))}
      </svg>
    </>
  );

  // Corner radius in cqi so it tracks card width the same way the SVG outline does.
  const shellClass = `group [container-type:inline-size] relative block h-full w-full rounded-[3.11cqi] ${ELEV_SHADOW} ${ELEV_SHADOW_HOVER} outline-none focus-visible:ring-4 focus-visible:ring-mist focus-visible:ring-offset-4 focus-visible:ring-offset-paper max-md:aspect-[675/375]`;

  if (card.kind === 'about' || !card.href) {
    return (
      <div className={shellClass} {...wakeProps}>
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

type BorderGeom = {
  r: number;
  L: number;
  R: number;
  T: number;
  B: number;
  midX: number;
};

function borderGeom(): BorderGeom {
  const i = BORDER / 2;
  const r = CORNER_R - i;
  return {
    r,
    L: i,
    R: CARD_W - i,
    T: i,
    B: CARD_H - i,
    midX: CARD_W / 2,
  };
}

/**
 * Two border halves from the top-edge midpoint to the bottom-edge midpoint
 * (left via top-left/left/bottom-left; right via top-right/right/bottom-right).
 */
function cardBorderHalves(): { left: string; right: string } {
  const { r, L, R, T, B, midX } = borderGeom();

  const left = [
    `M ${midX} ${T}`,
    `L ${L + r} ${T}`,
    `A ${r} ${r} 0 0 0 ${L} ${T + r}`,
    `L ${L} ${B - r}`,
    `A ${r} ${r} 0 0 0 ${L + r} ${B}`,
    `L ${midX} ${B}`,
  ].join(' ');

  const right = [
    `M ${midX} ${T}`,
    `L ${R - r} ${T}`,
    `A ${r} ${r} 0 0 1 ${R} ${T + r}`,
    `L ${R} ${B - r}`,
    `A ${r} ${r} 0 0 1 ${R - r} ${B}`,
    `L ${midX} ${B}`,
  ].join(' ');

  return { left, right };
}

/** Lengths along one half-path (symmetric left/right). */
function borderHalfSegments() {
  const { r, L, T, B, midX } = borderGeom();
  const top = midX - (L + r);
  const corner = (Math.PI / 2) * r;
  const side = B - T - 2 * r;
  const bottom = midX - (L + r);
  return {
    top,
    corner,
    side,
    bottom,
    total: top + corner + side + corner + bottom,
    T,
    B,
    r,
  };
}

/**
 * Hover wake band: compresses the 0→1 hoverBoost ease so paper + outline finish early
 * in the enter animation. Scroll fill never sees this — it latches to 0 or 1 upstream.
 */
const IMPACT_BAND = 0.1;

/** Hover splash ease. Scroll path already latched; binary inputs stay binary. */
function splashFill(f: number): number {
  if (f <= 0) return 0;
  if (f >= IMPACT_BAND) return 1;
  // Ease-out so the first frames of hover dump most of the fill.
  return 1 - Math.pow(1 - f / IMPACT_BAND, 3);
}

/**
 * Outline tracks the same wake as paper: flare to the side edges, then race down
 * with the paper frontier and meet at the bottom midpoint. Full latch → full outline.
 */
function borderProgressForFill(f: number): number {
  const { top, corner, side, bottom, total, T, B, r } = BORDER_SEGMENTS;
  if (f <= 0) return 0;

  const atSide = top + corner;
  const sideTop = T + r;
  const sideBot = B - r;
  const v = splashFill(f);
  if (v >= 1) return 1;

  const fillY = v * CARD_H;

  if (fillY <= sideTop) {
    const t = Math.min(Math.max(fillY / sideTop, 0), 1);
    return (atSide * Math.pow(t, 0.25)) / total;
  }
  if (fillY < sideBot) {
    return (atSide + (fillY - sideTop)) / total;
  }
  const t = Math.min(Math.max((fillY - sideBot) / (CARD_H - sideBot), 0), 1);
  return (atSide + side + (corner + bottom) * t) / total;
}

/**
 * Outer padding ≥ inner gap (both 6cqi). Logo + title (or about body) stay top;
 * section icon sits on the bottom edge — above the CTA when there is one.
 * Radius 21/675 ≈ 3.11cqi. Border stays 4px like Figma.
 */
const BASE =
  'flex h-full flex-col justify-between gap-[6cqi] overflow-hidden rounded-[3.11cqi] border-[4px] p-[6cqi]';

function CardContent({ card, inverted }: { card: TrailCardData; inverted: boolean }) {
  // Fill overlay is aria-hidden; keep it non-semantic so headings aren't duplicated.
  const Title = inverted ? 'p' : 'h2';
  const section = sectionIdForCard(card);

  if (card.kind === 'about') {
    return (
      <div className="flex min-h-0 flex-col gap-[2.4cqi]">
        <SectionIcon
          section={section}
          className="size-[18px]"
          size={TRAIL_ICON_PX}
          stroke={1.75}
        />
        <p className="min-h-0 text-[length:max(1rem,5.1cqi)] font-normal leading-[1.45]">
          {card.body}
        </p>
      </div>
    );
  }

  // Case studies inherit ExploreCard’s CTA; side/community keep their own labels.
  const linkLabel = card.linkLabel ?? (card.href ? 'Read case study' : undefined);

  return (
    <>
      <div className="flex min-h-0 flex-col gap-[2.4cqi]">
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

/** Brand mark — readable, still under the title’s weight. */
const BRAND_MARK_H = 'h-[4.2cqi]';

function Wordmark({ kind }: { kind?: TrailCardData['logo'] }) {
  if (kind === 'intuit') {
    return (
      <BrandMark
        label="Intuit"
        src="/images/trail/logo-intuit-mark.png"
        // 219×44
        className={`${BRAND_MARK_H} aspect-[219/44]`}
      />
    );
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
    return (
      <BrandMark
        label="Google"
        src="/images/trail/logo-google-mark.png"
        // 183×60
        className={`${BRAND_MARK_H} aspect-[183/60]`}
      />
    );
  }
  return null;
}

/** Cobalt/paper via currentColor — same asset works on both card fill layers. */
function BrandMark({
  label,
  src,
  className,
}: {
  label: string;
  src: string;
  className: string;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`block shrink-0 bg-current ${className}`}
      style={{
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'left center',
        maskPosition: 'left center',
      }}
    />
  );
}
