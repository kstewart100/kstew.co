import React, { useEffect, useMemo, useState } from 'react';
import {
  IconBackpack,
  IconCampfire,
  IconMap,
  IconShoe,
  type Icon,
} from '@tabler/icons-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  animate,
} from 'framer-motion';

import { tripIconSrc, type TripIconName } from './trips';

const SESSION_KEY = 'kstew-trail-intro-seen';
const INTRO_MS = 6400;
const EXIT_MS = 1120;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_EMPHASIZED = [0.05, 0.7, 0.1, 1] as const;

type ChipTone = 'cobalt' | 'paper' | 'lime' | 'ink' | 'mist' | 'navy';

type ChipDef =
  | { kind: 'trip'; name: TripIconName; tone: ChipTone; rotate: number }
  | { kind: 'tabler'; Icon: Icon; tone: ChipTone; rotate: number };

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
  const startX = fromLeft ? -36 - (index % 4) * 2 : 36 + (index % 4) * 2;
  const startY = -28 - (index % 3) * 4;
  const midX = fromLeft ? -8 : 8;
  const midY = -14;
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
          x: `${startX}vmin`,
          y: `${startY}vmin`,
          scale: 0.55,
          opacity: 0,
          rotate: spinIn,
        }}
        animate={{
          x: [`${startX}vmin`, `${midX}vmin`, '0vmin'],
          y: [`${startY}vmin`, `${midY}vmin`, '0vmin'],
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

function ProgressMark({ active }: { active: boolean }) {
  const progress = useMotionValue(0);
  const display = useTransform(progress, (v) => String(Math.round(v)));

  useEffect(() => {
    if (!active) return undefined;
    const controls = animate(progress, 100, {
      duration: INTRO_MS / 1000,
      ease: [0.4, 0, 0.2, 1],
    });
    return () => controls.stop();
  }, [active, progress]);

  return (
    <motion.div
      className="pointer-events-none absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(1.5rem,env(safe-area-inset-right))] select-none font-heading text-[clamp(4.5rem,14vw,9rem)] font-black leading-none tracking-[-0.06em] text-ink/[0.12] tabular-nums"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.3, ease: EASE_OUT }}
      aria-hidden="true"
    >
      <motion.span>{display}</motion.span>
    </motion.div>
  );
}

type FirstLoadIntroProps = {
  onComplete?: () => void;
};

/**
 * First-visit homepage intro — paper stage, trail icons slamming into a
 * pog stack, progress mark in the corner. Skip with reduced motion; force
 * replay with `?intro=1`.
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

          <ProgressMark active={phase === 'play'} />

          <span className="sr-only">Loading portfolio</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
