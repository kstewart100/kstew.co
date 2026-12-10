import React, { useEffect, useMemo, useState } from 'react';
import {
  IconBackpack,
  IconCampfire,
  IconMap,
  IconShoe,
  type Icon,
} from '@tabler/icons-react';
import { AnimatePresence, motion } from 'framer-motion';

import { tripIconSrc, type TripIconName } from './trips';

const SESSION_KEY = 'kstew-trail-intro-seen';
const INTRO_MS = 6400;
const EXIT_MS = 1120;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_EMPHASIZED = [0.05, 0.7, 0.1, 1] as const;

type ChipTone = 'cobalt' | 'paper' | 'lime' | 'ink' | 'mist' | 'navy';

type ChipDef =
  | { kind: 'trip'; name: TripIconName; tone: ChipTone; rotate: number }
  | { kind: 'tabler'; Icon: Icon; tone: ChipTone; rotate: number }
  | { kind: 'logo'; tone: ChipTone; rotate: number };

const TONE_CLASS: Record<ChipTone, string> = {
  cobalt: 'bg-cobalt text-paper shadow-[0_8px_16px_rgba(19,27,61,0.18)]',
  paper: 'bg-paper text-cobalt shadow-[0_8px_16px_rgba(19,27,61,0.14)] ring-1 ring-ink/10',
  lime: 'bg-lime text-ink shadow-[0_8px_16px_rgba(19,27,61,0.14)]',
  ink: 'bg-ink text-lime shadow-[0_8px_16px_rgba(19,27,61,0.2)]',
  mist: 'bg-mist text-cobalt shadow-[0_6px_12px_rgba(19,27,61,0.1)]',
  navy: 'bg-navy text-paper shadow-[0_8px_16px_rgba(19,27,61,0.18)]',
};

/**
 * Pog-stack rest — shared center with enough slip that lower rims peek out.
 * Offsets in vmin; rotate lives on ChipDef.
 */
const REST: Array<{ x: number; y: number; z: number }> = [
  { x: -1.6, y: 1.8, z: 1 },
  { x: 2.0, y: -1.1, z: 2 },
  { x: -0.8, y: -2.1, z: 3 },
  { x: 1.7, y: 1.4, z: 4 },
  { x: -2.2, y: 0.4, z: 5 },
  { x: 0.9, y: -1.7, z: 6 },
  { x: 0.2, y: 2.0, z: 7 },
  { x: -1.3, y: -0.9, z: 8 },
  { x: 1.9, y: 0.6, z: 9 },
  { x: -0.5, y: 0.3, z: 10 },
  { x: 0.6, y: -0.4, z: 11 },
  { x: 0, y: 0, z: 12 },
];

const CHIPS: ChipDef[] = [
  { kind: 'trip', name: 'mountain', tone: 'cobalt', rotate: -18 },
  { kind: 'tabler', Icon: IconBackpack, tone: 'paper', rotate: 14 },
  { kind: 'trip', name: 'boat', tone: 'lime', rotate: -9 },
  { kind: 'tabler', Icon: IconCampfire, tone: 'ink', rotate: 22 },
  { kind: 'trip', name: 'sunny', tone: 'mist', rotate: -26 },
  { kind: 'tabler', Icon: IconMap, tone: 'navy', rotate: 8 },
  { kind: 'trip', name: 'waterfall', tone: 'cobalt', rotate: 17 },
  { kind: 'tabler', Icon: IconShoe, tone: 'lime', rotate: -13 },
  { kind: 'trip', name: 'hut', tone: 'paper', rotate: 20 },
  { kind: 'trip', name: 'waves', tone: 'ink', rotate: -7 },
  { kind: 'trip', name: 'trail-sign', tone: 'cobalt', rotate: 11 },
  /** Lands last — top of the pog stack. */
  { kind: 'logo', tone: 'paper', rotate: 4 },
];

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function introQuery() {
  if (typeof window === 'undefined') {
    return { force: false, hold: false };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    force: params.get('intro') === '1',
    hold: params.get('hold') === '1',
  };
}

function shouldPlayIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (prefersReducedMotion()) return false;
  if (introQuery().force) return true;
  try {
    return sessionStorage.getItem(SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    /* ignore */
  }
}

function ChipGlyph({ chip }: { chip: ChipDef }) {
  if (chip.kind === 'logo') {
    // Same K mark as TrailKBadge — cropped tighter + larger so it fills the pog.
    return (
      <svg
        viewBox="12 8 18 24"
        className="h-[3.35rem] w-[3.35rem] md:h-[3.75rem] md:w-[3.75rem]"
        aria-hidden="true"
      >
        <g
          stroke="currentColor"
          strokeWidth="2.35"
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

  if (chip.kind === 'tabler') {
    const Icon = chip.Icon;
    return <Icon size={32} stroke={1.75} aria-hidden="true" className="md:h-9 md:w-9" />;
  }

  return (
    <span
      aria-hidden="true"
      className="block h-8 w-8 bg-current md:h-9 md:w-9"
      style={{
        WebkitMask: `url(${tripIconSrc(chip.name)}) center / contain no-repeat`,
        mask: `url(${tripIconSrc(chip.name)}) center / contain no-repeat`,
      }}
    />
  );
}

/** Framer Motion interpolates px numbers; vmin strings snap to the end state. */
function vminPx(n: number) {
  if (typeof window === 'undefined') return n;
  return (n * Math.min(window.innerWidth, window.innerHeight)) / 100;
}

function IntroChip({
  chip,
  rest,
  index,
  total,
}: {
  chip: ChipDef;
  rest: { x: number; y: number; z: number };
  index: number;
  total: number;
}) {
  // Slam in from alternating sides / above — land on the same pog stack.
  const delay = 0.12 + index * (3.1 / Math.max(total - 1, 1));
  const fromLeft = index % 2 === 0;
  const startX = vminPx(fromLeft ? -36 - (index % 4) * 2 : 36 + (index % 4) * 2);
  const startY = vminPx(-28 - (index % 3) * 4);
  const midX = vminPx(fromLeft ? -8 : 8);
  const midY = vminPx(-14);
  const spinIn = chip.rotate + (fromLeft ? -120 : 120);

  return (
    <div
      className="absolute left-1/2 top-1/2"
      style={{
        zIndex: rest.z,
        transform: `translate(calc(-50% + ${rest.x}vmin), calc(-50% + ${rest.y}vmin))`,
      }}
    >
      <motion.div
        className={`flex h-[5rem] w-[5rem] items-center justify-center rounded-full md:h-[5.5rem] md:w-[5.5rem] ${TONE_CLASS[chip.tone]}`}
        initial={{
          x: startX,
          y: startY,
          scale: 0.55,
          opacity: 0,
          rotate: spinIn,
        }}
        animate={{
          x: [startX, midX, 0],
          y: [startY, midY, 0],
          scale: [0.55, 1.12, 1],
          opacity: [0, 1, 1],
          rotate: [spinIn, chip.rotate + (fromLeft ? 18 : -18), chip.rotate],
        }}
        transition={{
          duration: 1.44,
          delay,
          times: [0, 0.62, 1],
          ease: EASE_EMPHASIZED,
        }}
      >
        <ChipGlyph chip={chip} />
      </motion.div>
    </div>
  );
}

type FirstLoadIntroProps = {
  onComplete?: () => void;
};

/**
 * First-visit homepage intro — paper stage, trail icons slamming into a
 * pog stack. Skip with reduced motion; force replay with `?intro=1`.
 */
export function FirstLoadIntro({ onComplete }: FirstLoadIntroProps) {
  const [phase, setPhase] = useState<'idle' | 'play' | 'exit' | 'done'>(() =>
    shouldPlayIntro() ? 'play' : 'done',
  );

  const chips = useMemo(
    () =>
      CHIPS.map((chip, i) => ({
        chip,
        rest: REST[i % REST.length],
      })),
    [],
  );

  useEffect(() => {
    if (phase !== 'play') return undefined;

    document.documentElement.classList.add('trail-intro-lock');
    // `?hold=1` freezes on the piled icons for review / screenshots.
    if (introQuery().hold) {
      return () => document.documentElement.classList.remove('trail-intro-lock');
    }

    const exitAt = window.setTimeout(() => setPhase('exit'), INTRO_MS);
    return () => {
      window.clearTimeout(exitAt);
      document.documentElement.classList.remove('trail-intro-lock');
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'exit') return undefined;

    markIntroSeen();
    const doneAt = window.setTimeout(() => {
      document.documentElement.classList.remove('trail-intro-lock');
      setPhase('done');
      onComplete?.();
    }, EXIT_MS);
    return () => window.clearTimeout(doneAt);
  }, [phase, onComplete]);

  if (phase === 'done' || phase === 'idle') return null;

  return (
    <AnimatePresence>
      {phase === 'play' || phase === 'exit' ? (
        <motion.div
          key="trail-intro"
          className="fixed inset-0 z-[100] overflow-hidden bg-paper"
          role="status"
          aria-live="polite"
          aria-label="Loading"
          initial={{ opacity: 1 }}
          animate={
            phase === 'exit'
              ? { opacity: 0, scale: 1.02 }
              : { opacity: 1, scale: 1 }
          }
          exit={{ opacity: 0 }}
          transition={{ duration: EXIT_MS / 1000, ease: EASE_OUT }}
        >
          <div className="absolute inset-0 surface-grain" aria-hidden="true" />

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative h-[min(28vmin,12rem)] w-[min(28vmin,12rem)]">
              {chips.map(({ chip, rest }, index) => (
                <IntroChip
                  key={index}
                  chip={chip}
                  rest={rest}
                  index={index}
                  total={chips.length}
                />
              ))}
            </div>
          </div>

          <span className="sr-only">Loading portfolio</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
