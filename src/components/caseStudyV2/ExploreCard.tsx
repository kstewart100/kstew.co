import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';

const MotionLink = motion.create(Link);

import { SectionIcon } from '../trail/sectionIcons';
import { TRAIL_ICON_PX } from '../trail/TripIcon';
import type { TrailSectionId } from '../trail/TrailScrollSpy';

export type ExploreCardProps = {
  logo?: 'google' | 'intuit' | 'home';
  title: string;
  href: string;
  linkLabel?: string;
  /** Section glyph — same outdoor set as homepage trail cards. */
  section?: TrailSectionId;
  className?: string;
};

/** Match TrailCard artboard geometry so the outline wake reads identically. */
const CARD_W = 675;
const CARD_H = 375;
const CORNER_R = 21;
const BORDER = 4;
const IMPACT_BAND = 0.1;

const { left: BORDER_LEFT, right: BORDER_RIGHT } = cardBorderHalves();
const BORDER_SEGMENTS = borderHalfSegments();

const ELEV_SHADOW = 'shadow-[0px_8px_16px_rgba(19,27,61,0.12)]';
/** Snap lift + eased shadow (matches TrailCard; no transform transition). */
const ELEV_SHADOW_HOVER =
  'hover:-translate-y-0.5 hover:shadow-[0px_14px_28px_rgba(19,27,61,0.18)] transition-[box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]';

const BASE =
  'flex h-full flex-col justify-between gap-[6cqi] overflow-hidden rounded-[3.11cqi] border-[4px] p-[6cqi]';

const WAKE_EASE = [0.23, 1, 0.32, 1] as const;

/**
 * TrailCard-matched placard for “Keep exploring”.
 * Same cobalt → paper wake + outline draw as the homepage; hover/focus stands in
 * for the scroll tip so the interaction language stays consistent off the trail.
 */
export function ExploreCard({
  logo,
  title,
  href,
  linkLabel = 'Read case study',
  section = 'work',
  className = '',
}: ExploreCardProps) {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(false);
  const [fineHover, setFineHover] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true,
  );
  const fill = useMotionValue(fineHover ? 0 : 1);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFineHover(mq.matches);
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    // Touch / coarse pointers: show the filled (paper) rest state — no hover to teach the wake.
    if (!fineHover) {
      fill.set(1);
      return;
    }
    const controls = animate(fill, active ? 1 : 0, {
      duration: reduceMotion ? 0 : active ? 0.55 : 0.4,
      ease: WAKE_EASE,
    });
    return () => controls.stop();
  }, [active, fineHover, fill, reduceMotion]);

  const clipPath = useTransform(fill, (f) => {
    const v = splashFill(f);
    return `inset(0 0 ${(1 - v) * 100}% 0)`;
  });
  const strokeOffset = useTransform(fill, (f) => 1 - borderProgressForFill(f));

  const shellClass = `[container-type:inline-size] group relative block aspect-[675/375] w-full rounded-[3.11cqi] ${ELEV_SHADOW} ${ELEV_SHADOW_HOVER} outline-none focus-visible:ring-4 focus-visible:ring-mist focus-visible:ring-offset-4 focus-visible:ring-offset-paper ${className}`.trim();

  return (
    <MotionLink
      to={href}
      className={shellClass}
      onHoverStart={() => setActive(true)}
      onHoverEnd={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    >
      <div className={`${BASE} border-transparent bg-cobalt text-paper`}>
        <CardContent
          logo={logo}
          title={title}
          linkLabel={linkLabel}
          section={section}
          inverted={false}
        />
      </div>
      <motion.div
        aria-hidden="true"
        style={{ clipPath }}
        className={`${BASE} absolute inset-0 border-transparent bg-paper text-cobalt`}
      >
        <CardContent
          logo={logo}
          title={title}
          linkLabel={linkLabel}
          section={section}
          inverted
        />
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
    </MotionLink>
  );
}

function CardContent({
  logo,
  title,
  linkLabel,
  section,
  inverted,
}: {
  logo?: ExploreCardProps['logo'];
  title: string;
  linkLabel?: string;
  section: TrailSectionId;
  inverted: boolean;
}) {
  const Title = inverted ? 'p' : 'h3';

  return (
    <>
      <div className="flex min-h-0 flex-col gap-[2.4cqi]">
        <CardMark kind={logo} />
        <Title className="text-[length:max(1.4rem,6.4cqi)] font-semibold leading-[1.1] tracking-[-0.025em]">
          {title}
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

const BRAND_MARK_H = 'h-[4.2cqi]';

function CardMark({ kind }: { kind?: ExploreCardProps['logo'] }) {
  if (kind === 'home') {
    return (
      <span className="self-start text-[length:max(0.9375rem,3.8cqi)] font-semibold leading-none tracking-[-0.01em]">
        Home
      </span>
    );
  }

  if (kind === 'intuit') {
    return (
      <BrandMark
        label="Intuit"
        src="/images/trail/logo-intuit-mark.png"
        className={`${BRAND_MARK_H} aspect-[219/44]`}
      />
    );
  }

  if (kind === 'google') {
    return (
      <BrandMark
        label="Google"
        src="/images/trail/logo-google-mark.png"
        className={`${BRAND_MARK_H} aspect-[183/60]`}
      />
    );
  }

  return null;
}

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
      className={`block w-fit shrink-0 self-start bg-current ${className}`}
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

function splashFill(f: number): number {
  if (f <= 0) return 0;
  if (f >= IMPACT_BAND) return 1;
  return 1 - Math.pow(1 - f / IMPACT_BAND, 3);
}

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
