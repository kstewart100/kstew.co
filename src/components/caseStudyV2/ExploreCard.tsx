import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'framer-motion';

const MotionLink = motion.create(Link);

import { CompanyWordmark } from '../CompanyWordmark';
import { useCardOutline } from '../trail/cardOutline';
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

/** Soft elev on the paper fill only — cobalt rest state stays flat. */
const ELEV_SHADOW = 'shadow-[0px_8px_16px_rgba(19,27,61,0.12)]';
/** Snap lift once filled (matches TrailCard; no transform transition). */
const ELEV_SHADOW_HOVER =
  'hover:-translate-y-0.5 hover:shadow-[0px_14px_28px_rgba(19,27,61,0.18)]';

/** Matches the map-key rail / TrailCard fill: opacity-only, 300ms. */
const KEY_FADE = {
  duration: 0.3,
  ease: [0.23, 1, 0.32, 1] as const,
};
const KEY_FADE_CSS =
  'transition-[box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]';

const BASE =
  'flex w-full flex-col justify-between gap-[6cqi] overflow-hidden rounded-[3.11cqi] border-solid p-[6cqi]';

/**
 * TrailCard-matched placard for “Keep exploring”.
 * Same cobalt → paper fade as the homepage; hover/focus stands in for the
 * scroll tip so the interaction language stays consistent off the trail.
 */
export function ExploreCard({
  logo,
  title,
  href,
  linkLabel = 'Read case study',
  section = 'work',
  className = '',
}: ExploreCardProps) {
  const [active, setActive] = useState(false);
  const [fineHover, setFineHover] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true,
  );
  const fill = useMotionValue(fineHover ? 0 : 1);
  const overlayOpacity = useMotionValue(fineHover ? 0 : 1);
  const outlineOpacity = useMotionValue(fineHover ? 0 : 1);
  const [elevated, setElevated] = useState(!fineHover);
  const reduceMotion = useReducedMotion();
  const { ref: outlineRef, halves, stroke } = useCardOutline();
  const borderStyle = { borderWidth: stroke };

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
      setElevated(true);
      return;
    }
    fill.set(active ? 1 : 0);
  }, [active, fineHover, fill]);

  useMotionValueEvent(fill, 'change', (v) => {
    const on = v > 0;
    const target = on ? 1 : 0;
    const transition = reduceMotion ? { duration: 0 } : KEY_FADE;
    void animate(overlayOpacity, target, transition);
    void animate(outlineOpacity, target, transition);
    setElevated(on);
  });

  // No fixed aspect — long titles must grow the card. flex-1 + overflow-hidden
  // would zero the automatic min-height and crush the wordmark into the title.
  const shellClass = `[container-type:inline-size] group relative flex w-full flex-col rounded-[3.11cqi] ${KEY_FADE_CSS} ${
    elevated ? ELEV_SHADOW : 'shadow-none'
  } ${elevated ? ELEV_SHADOW_HOVER : ''} outline-none focus-visible:ring-4 focus-visible:ring-mist focus-visible:ring-offset-4 focus-visible:ring-offset-paper ${className}`.trim();

  return (
    <MotionLink
      to={href}
      className={shellClass}
      onHoverStart={() => setActive(true)}
      onHoverEnd={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    >
      <div
        className={`${BASE} border-transparent bg-cobalt text-paper`}
        style={borderStyle}
      >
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
        style={{ opacity: overlayOpacity, ...borderStyle }}
        className={`${BASE} pointer-events-none absolute inset-0 border-transparent bg-paper text-cobalt`}
      >
        <CardContent
          logo={logo}
          title={title}
          linkLabel={linkLabel}
          section={section}
          inverted
        />
      </motion.div>
      <motion.svg
        ref={outlineRef}
        aria-hidden="true"
        style={{ opacity: outlineOpacity }}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-cobalt transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:text-cobalt-bright group-focus-visible:text-cobalt-bright"
        fill="none"
      >
        {(halves ? [halves.left, halves.right] : []).map((d, i) => (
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
      <div className="flex flex-col gap-[2.4cqi]">
        <CardMark kind={logo} />
        <Title className="font-heading text-[length:max(1.4rem,6.4cqi)] font-semibold leading-[1.1] tracking-[-0.025em]">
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

const BRAND_MARK_H = 'h-[4.2cqi] w-auto shrink-0 self-start';

function CardMark({ kind }: { kind?: ExploreCardProps['logo'] }) {
  if (kind === 'home') {
    return (
      <span className="self-start text-[length:max(0.9375rem,3.8cqi)] font-semibold leading-none tracking-[-0.01em]">
        Home
      </span>
    );
  }

  if (kind === 'intuit') {
    return <CompanyWordmark name="Intuit" className={`${BRAND_MARK_H} aspect-[219/44]`} />;
  }

  if (kind === 'google') {
    return <CompanyWordmark name="Google" className={`${BRAND_MARK_H} aspect-[183/60]`} />;
  }

  return null;
}

