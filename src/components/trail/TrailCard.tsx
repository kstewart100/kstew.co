import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useTransform, type MotionValue } from 'framer-motion';

import type { TrailCardData } from './cards';

/** Design-size card (artboard units) — SVG path scales with the laid-out box. */
const CARD_W = 675;
const CARD_H = 375;
const CORNER_R = 21;
const BORDER = 4;

/** Cobalt outline halves: top midpoint → left/right → meet at bottom midpoint. */
const { left: BORDER_LEFT, right: BORDER_RIGHT } = cardBorderHalves();
/** Path-length fractions keyed to fill Y so stroke tips stay level with the fill. */
const BORDER_SEGMENTS = borderHalfSegments();

/**
 * A card beside the Milford spine. Starts cobalt; a paper copy sits over it, clipped from
 * the bottom. Fill (0–1) tracks how far down the path the marker has reached through the
 * card (farthest Y along the path so far — uphill snakes don't flutter the edge back up).
 * Cobalt strokes run from the top midpoint to both side edges, then descend with the fill
 * so each tip stays on the fill line and meets at the bottom midpoint when fill completes.
 *
 * Type and padding use container query units so they scale with the artboard-sized box
 * (675×375 in Figma) instead of overflowing at narrower viewports.
 */
export function TrailCard({ card, fill }: { card: TrailCardData; fill: MotionValue<number> }) {
  // Hold paper fill until the cobalt outline has reached both side edges, then descend together.
  const clipPath = useTransform(fill, (f) => {
    const v = visualFillForPointer(f);
    return `inset(0 0 ${(1 - v) * 100}% 0)`;
  });
  const strokeOffset = useTransform(fill, (f) => 1 - borderProgressForFill(f));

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
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        viewBox={`0 0 ${CARD_W} ${CARD_H}`}
        fill="none"
      >
        {[BORDER_LEFT, BORDER_RIGHT].map((d) => (
          <motion.path
            key={d}
            d={d}
            stroke="#2F48D8"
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

  // Corner radius in cqi so it tracks card width the same way the SVG outline (viewBox units) does.
  const shellClass =
    '[container-type:inline-size] relative block h-full w-full rounded-[3.11cqi] shadow-[0px_13.5px_36px_-6px_rgba(19,27,61,0.14)] outline-none focus-visible:ring-4 focus-visible:ring-mist focus-visible:ring-offset-4 focus-visible:ring-offset-paper max-md:aspect-[675/375]';

  if (card.kind === 'about' || !card.href) {
    return <div className={shellClass}>{layers}</div>;
  }

  return (
    <Link to={card.href} className={`group ${shellClass}`}>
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

/** Pointer progress through the top band used to run the outline out to the side edges. */
function edgeBand(): number {
  const { T, r } = BORDER_SEGMENTS;
  return (T + r) / CARD_H;
}

/**
 * Paper fill stays at 0 while the cobalt outline runs to the side edges; once the pointer
 * clears that band, fill resumes at the side-top level (equal to `f`) so the
 * fill line and stroke tips start descending together.
 */
function visualFillForPointer(f: number): number {
  if (f <= edgeBand()) return 0;
  return f;
}

/**
 * Phase 1 (pointer in top band): cobalt outline runs top midpoint → both side edges.
 * Phase 2: tips descend with the visual fill line, meeting at the bottom midpoint.
 */
function borderProgressForFill(f: number): number {
  const { top, corner, side, bottom, total, T, B, r } = BORDER_SEGMENTS;
  if (f <= 0) return 0;
  if (f >= 1) return 1;

  const edge = edgeBand();
  const atSide = top + corner;
  const sideTop = T + r;
  const sideBot = B - r;

  // Phase 1 — reach the side edges before any paper fill.
  if (f <= edge) {
    return (atSide * (f / edge)) / total;
  }

  // Phase 2 — tip Y matches the visual fill frontier.
  const v = visualFillForPointer(f);
  const fillY = v * CARD_H;

  if (fillY <= sideTop) {
    return atSide / total;
  }
  if (fillY < sideBot) {
    return (atSide + (fillY - sideTop)) / total;
  }
  const t = Math.min(Math.max((fillY - sideBot) / (CARD_H - sideBot), 0), 1);
  return (atSide + side + (corner + bottom) * t) / total;
}

/** ~36px pad / 675 card ≈ 5.3cqi; gap ~40/675 ≈ 6cqi; radius 21/675 ≈ 3.11cqi. Border stays 4px like Figma. */
const BASE =
  'flex h-full flex-col justify-between gap-[6cqi] overflow-hidden rounded-[3.11cqi] border-[4px] p-[5.3cqi]';

function CardContent({ card, inverted }: { card: TrailCardData; inverted: boolean }) {
  // Fill overlay is aria-hidden; keep it non-semantic so headings aren't duplicated.
  const Title = inverted ? 'p' : 'h3';

  if (card.kind === 'about') {
    return (
      <p className="min-h-0 text-[length:5.1cqi] font-normal leading-[1.45]">
        I&apos;m a Bay Area native and content designer with 10+ years across startups, agencies,
        Google, and Intuit. I design content for products that feel good to use.
      </p>
    );
  }

  return (
    <>
      <div className="flex min-h-0 flex-col gap-[2.4cqi]">
        <Wordmark kind={card.logo} />
        <Title className="text-[length:5.1cqi] font-semibold leading-[1.12] tracking-[-0.02em]">
          {card.title}
        </Title>
        {card.tags && (
          <ul className="flex flex-wrap gap-[0.9cqi]">
            {card.tags.map((t) => (
              <li
                key={t}
                className="whitespace-nowrap rounded-full border border-current px-[1.5cqi] py-[0.6cqi] text-[length:3.75cqi] leading-none"
              >
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>
      {card.linkLabel ? (
        <p
          className={`shrink-0 text-[length:4cqi] font-medium leading-[1.35] ${
            inverted ? 'text-cobalt' : 'text-paper'
          }`}
        >
          {card.linkLabel}{' '}
          <span className="inline-block transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1">
            →
          </span>
        </p>
      ) : (
        <p className="shrink-0 text-[length:4cqi] font-normal leading-[1.35]">
          {card.stat && <strong className="font-bold">{card.stat} </strong>}
          {card.outcome}
        </p>
      )}
    </>
  );
}

function Wordmark({ kind }: { kind?: TrailCardData['logo'] }) {
  if (kind === 'intuit') {
    return (
      <span className="text-[length:4cqi] font-extrabold uppercase leading-none tracking-[0.12em]">
        Intuit
      </span>
    );
  }
  if (kind === 'side') {
    return <span className="text-[length:4cqi] font-bold leading-none">Side trails</span>;
  }
  return (
    <span className="text-[length:4cqi] font-medium leading-none tracking-[-0.02em]">Google</span>
  );
}
