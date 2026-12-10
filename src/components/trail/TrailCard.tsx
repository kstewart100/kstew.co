import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'framer-motion';

import type { TrailCardData } from './cards';
import { SectionIcon, sectionIdForCard } from './sectionIcons';
import { TRAIL_ICON_PX } from './TripIcon';

/** Design-size card width (artboard units) — corner radius is 21/675 of the laid-out width. */
const CARD_W = 675;
const CORNER_R = 21;
const BORDER = 4;

/** Soft elev: blur = 2× Y; opacity softens as the surface rises. */
const ELEV_SHADOW = 'shadow-[0px_8px_16px_rgba(19,27,61,0.12)]';
/**
 * Hover steps one elev level. Translate snaps (no transform transition) so text
 * never re-rasters through fractional pixels; shadow eases for the soft lift.
 */
const ELEV_SHADOW_HOVER =
  'hover:-translate-y-0.5 hover:shadow-[0px_14px_28px_rgba(19,27,61,0.18)] transition-[box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]';

/**
 * A card beside the Milford spine. Starts cobalt; a paper copy sits over it.
 * Fill is binary and instant: tip on the card (or hover/focus) → full paper +
 * outline; otherwise empty. No directional wipe or partial scrub states.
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
  const outlineRef = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  // Outline is drawn in real px so the stroke sits on the card edge at any aspect ratio.
  useEffect(() => {
    const el = outlineRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox((prev) =>
        prev.w === width && prev.h === height ? prev : { w: width, h: height },
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const border = useMemo(
    () => (box.w > 0 && box.h > 0 ? cardBorderHalves(box.w, box.h) : null),
    [box.w, box.h],
  );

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

  // Scroll + hover are all-or-nothing snaps — no directional fill animation.
  const scrollLatch = useTransform(fill, (f): number => (f > 0 ? 1 : 0));
  const visualFill = useTransform(
    [scrollLatch, hoverBoost],
    ([scroll, hover]: number[]) => Math.max(scroll, hover),
  );
  const clipPath = useTransform(visualFill, (f) =>
    f > 0 ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)',
  );
  const strokeOffset = useTransform(visualFill, (f) => (f > 0 ? 0 : 1));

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
        style={{ clipPath }}
        className={`${BASE} absolute inset-0 border-transparent bg-paper text-cobalt`}
      >
        <CardContent card={card} inverted />
      </motion.div>
      <svg
        ref={outlineRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible text-cobalt transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          isAbout
            ? ''
            : 'group-hover:text-cobalt-bright group-focus-visible:text-cobalt-bright'
        }`}
        fill="none"
      >
        {(border ? [border.left, border.right] : []).map((d, i) => (
          <motion.path
            key={i}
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
  // About is static copy (no link) — skip lift + wake hover; scroll fill still applies.
  const shellClass = `group [container-type:inline-size] relative block h-full w-full rounded-[3.11cqi] ${ELEV_SHADOW} ${
    isAbout ? '' : ELEV_SHADOW_HOVER
  } outline-none focus-visible:ring-4 focus-visible:ring-mist focus-visible:ring-offset-4 focus-visible:ring-offset-paper max-md:aspect-[675/375}`;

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

type BorderGeom = {
  r: number;
  L: number;
  R: number;
  T: number;
  B: number;
  midX: number;
};

/** Stroke (BORDER + 1 px) centered BORDER/2 in, so its outer edge sits just past the card edge. */
function borderGeom(w: number, h: number): BorderGeom {
  const i = BORDER / 2;
  const r = Math.max((CORNER_R / CARD_W) * w - i, 0);
  return {
    r,
    L: i,
    R: w - i,
    T: i,
    B: h - i,
    midX: w / 2,
  };
}

/**
 * Two border halves from the top-edge midpoint to the bottom-edge midpoint
 * (left via top-left/left/bottom-left; right via top-right/right/bottom-right).
 */
function cardBorderHalves(w: number, h: number): { left: string; right: string } {
  const { r, L, R, T, B, midX } = borderGeom(w, h);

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
    // 2.67cqi = 18px at 675 — keep the icon in artboard units so it doesn’t eat the bottom gap.
    return (
      <div className="flex max-h-full min-h-0 flex-col gap-[2.4cqi] overflow-hidden">
        <SectionIcon
          section={section}
          className="size-[2.67cqi]"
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
