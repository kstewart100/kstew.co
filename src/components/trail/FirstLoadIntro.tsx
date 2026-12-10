import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';

import { TrailKBadge } from './TrailChrome';

const SESSION_KEY = 'kstew-trail-intro-seen';
/** Same mark as the nav badge — just larger in the center. */
const INTRO_BADGE_CLASS = 'h-40 w-40 md:h-[11rem] md:w-[11rem]';
/**
 * Desktop: coin → tip pulse → cobalt wash → fly to header → curtain lift.
 * Mobile (max-width 767px): coin → tip pulse → curtain lift (no wash / fly).
 */
/** Short beat with the coin on screen before the tip pulse starts. */
const PULSE_AT_S = 0.35;
/** Matches Trail.tsx tip pulse (desktop). */
const PULSE_MS = 1400;
/** Mobile pulse — shorter so the first-load beat doesn’t feel like a wait. */
const MOBILE_PULSE_AT_S = 0.12;
const MOBILE_PULSE_MS = 720;
const PULSE_SCALE = 1.75;
const PULSE_EASE = [0.23, 1, 0.32, 1] as const;
/** Cobalt flood after one full tip-pulse cycle (desktop only). */
const WASH_AT_S = PULSE_AT_S + PULSE_MS / 1000 + 0.15;
const WASH_MS = 920;
/** Hold the full cobalt field, then start the header handoff (desktop). */
const INTRO_MS = Math.round((WASH_AT_S + WASH_MS / 1000 + 0.85) * 1000);
/** Mobile: snappy pulse + brief hold, then curtain (~1.0s before lift). */
const MOBILE_INTRO_MS = Math.round(
  (MOBILE_PULSE_AT_S + MOBILE_PULSE_MS / 1000 + 0.18) * 1000,
);
/** K flies to the header badge (ring fades), then the cobalt curtain lifts. */
const HAND_MS = 1100;
const LIFT_MS = 1200;
/** Mobile curtain — quicker reveal once the pulse lands. */
const MOBILE_LIFT_MS = 720;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_WASH = [0.22, 1, 0.36, 1] as const;

const MOBILE_MQ = '(max-width: 767px)';

type IntroPhase = 'idle' | 'play' | 'handoff' | 'lift' | 'done';

type FlyRect = { left: number; top: number; size: number };

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function isMobileIntro(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia(MOBILE_MQ).matches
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
  // ?intro=1 must win so mobile QA works even with Reduce Motion on.
  if (introQuery().force) return true;
  if (prefersReducedMotion()) return false;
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

function readRect(el: Element | null): FlyRect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  return {
    left: r.left,
    top: r.top,
    size: Math.min(r.width, r.height),
  };
}

function setMobileIntroClass(on: boolean) {
  document.documentElement.classList.toggle('trail-intro-mobile', on);
}

function IntroK({ hide = false, mobile = false }: { hide?: boolean; mobile?: boolean }) {
  const reduceMotion = prefersReducedMotion();
  const pulseDelay = mobile ? MOBILE_PULSE_AT_S : PULSE_AT_S;
  const pulseMs = mobile ? MOBILE_PULSE_MS : PULSE_MS;

  return (
    <div
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ visibility: hide ? 'hidden' : 'visible' }}
    >
      <div data-intro-k-coin="" className="relative">
        {/* Tip-pulse language — cobalt disk scales out and fades. */}
        {!reduceMotion && !hide ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[calc(8.325%-2px)] rounded-full bg-cobalt"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, PULSE_SCALE], opacity: [0.9, 0] }}
            transition={{
              delay: pulseDelay,
              duration: pulseMs / 1000,
              ease: PULSE_EASE,
              // Mobile: one beat then curtain. Desktop: keep pulsing under the wash.
              repeat: mobile ? 0 : Infinity,
              repeatDelay: 0,
            }}
          />
        ) : null}
        {/* Same SVG + proportions as the nav mark — only the box size differs. */}
        <div className="relative">
          <TrailKBadge ring className={INTRO_BADGE_CLASS} />
        </div>
      </div>
    </div>
  );
}

/** Fixed-position K that FLIPs from center into the header badge (desktop). */
function FlyingK({ from, to }: { from: FlyRect; to: FlyRect }) {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[110]"
      initial={{
        x: from.left,
        y: from.top,
        width: from.size,
        height: from.size,
      }}
      animate={{
        x: to.left,
        y: to.top,
        width: to.size,
        height: to.size,
      }}
      transition={{ duration: HAND_MS / 1000, ease: EASE_OUT }}
      style={{ willChange: 'transform' }}
    >
      <div className="relative h-full w-full">
        <TrailKBadge className="h-full w-full" />
        {/* Ring fades out as the coin settles into the header mark. */}
        <motion.svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 40 40"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: HAND_MS / 1000, ease: EASE_OUT }}
        >
          <circle
            cx="20"
            cy="20"
            r="16.67"
            fill="none"
            stroke="#2F48D8"
            strokeWidth={4}
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>
      </div>
    </motion.div>
  );
}

type FirstLoadIntroProps = {
  onComplete?: () => void;
};

/**
 * First-visit homepage intro.
 * Desktop: coin → tip pulse → cobalt wash → fly to header → curtain lift.
 * Mobile: coin → tip pulse → curtain lift (nav K already visible).
 * Skip with reduced motion; force with `?intro=1` (overrides Reduce Motion).
 * Note: `?hold=1` freezes before handoff / lift (after pulse on mobile).
 *
 * index.html always shows a paper+K boot veil on `/` so slow phones never paint
 * the trail piece-by-piece under an empty root. This component clears that veil.
 */
export function FirstLoadIntro({ onComplete }: FirstLoadIntroProps) {
  const [mobile] = useState(() => isMobileIntro());
  const [phase, setPhase] = useState<IntroPhase>(() => {
    const play = shouldPlayIntro();
    // Sync lock with the boot script; leave trail-intro-booting up until painted.
    if (play) {
      document.documentElement.classList.add('trail-intro-lock');
      if (isMobileIntro()) setMobileIntroClass(true);
    }
    return play ? 'play' : 'done';
  });
  const [flyFrom, setFlyFrom] = useState<FlyRect | null>(null);
  const [flyTo, setFlyTo] = useState<FlyRect | null>(null);
  /** Survives Strict Mode effect remounts so we only schedule the next beat once. */
  const handoffTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (phase === 'done' || phase === 'idle') {
      // Double rAF: let the first React frame paint under the veil, then lift.
      let inner = 0;
      const outer = window.requestAnimationFrame(() => {
        inner = window.requestAnimationFrame(() => {
          document.documentElement.classList.remove(
            'trail-intro-lock',
            'trail-intro-booting',
            'trail-intro-mobile',
          );
          onComplete?.();
        });
      });
      return () => {
        window.cancelAnimationFrame(outer);
        window.cancelAnimationFrame(inner);
      };
    }

    document.documentElement.classList.add('trail-intro-lock');
    setMobileIntroClass(mobile);
    // Wait one frame so the intro overlay is painted, then drop the boot veil.
    const bootClear = window.requestAnimationFrame(() => {
      document.documentElement.classList.remove('trail-intro-booting');
    });

    // `?hold=1` freezes after pulse (mobile) / wash (desktop).
    if (phase === 'play' && introQuery().hold) {
      return () => window.cancelAnimationFrame(bootClear);
    }

    if (phase === 'play' && handoffTimerRef.current == null) {
      handoffTimerRef.current = window.setTimeout(() => {
        if (mobile) {
          markIntroSeen();
          setPhase('lift');
        } else {
          setPhase('handoff');
        }
      }, mobile ? MOBILE_INTRO_MS : INTRO_MS);
    }
    return () => window.cancelAnimationFrame(bootClear);
  }, [phase, onComplete, mobile]);

  useLayoutEffect(() => {
    if (mobile || phase !== 'handoff') return;

    const from =
      readRect(document.querySelector('[data-intro-k-coin]')) ??
      ({
        left: window.innerWidth / 2 - 40,
        top: window.innerHeight / 2 - 40,
        size: 80,
      } satisfies FlyRect);

    const to =
      readRect(document.querySelector('[data-intro-k-target]')) ??
      ({
        left: 24,
        top: 18,
        size: 36,
      } satisfies FlyRect);

    setFlyFrom(from);
    setFlyTo(to);
  }, [phase, mobile]);

  useEffect(() => {
    if (mobile || phase !== 'handoff' || !flyFrom || !flyTo) return undefined;

    markIntroSeen();
    const liftAt = window.setTimeout(() => setPhase('lift'), HAND_MS);
    return () => window.clearTimeout(liftAt);
  }, [phase, flyFrom, flyTo, mobile]);

  useEffect(() => {
    if (phase !== 'lift') return undefined;

    const liftMs = mobile ? MOBILE_LIFT_MS : LIFT_MS;
    const doneAt = window.setTimeout(() => {
      // Unmount overlay; the done-phase layout effect reveals the nav K / clears boot.
      setPhase('done');
    }, liftMs);
    return () => window.clearTimeout(doneAt);
  }, [phase, mobile]);

  useEffect(
    () => () => {
      if (handoffTimerRef.current != null) {
        window.clearTimeout(handoffTimerRef.current);
        handoffTimerRef.current = null;
      }
      document.documentElement.classList.remove(
        'trail-intro-lock',
        'trail-intro-booting',
        'trail-intro-mobile',
      );
    },
    [],
  );

  if (phase === 'done' || phase === 'idle') return null;

  const handingOff = !mobile && (phase === 'handoff' || phase === 'lift');
  const lifting = phase === 'lift';
  const flying = Boolean(handingOff && flyFrom && flyTo);
  const liftMs = mobile ? MOBILE_LIFT_MS : LIFT_MS;
  const liftY =
    typeof window !== 'undefined' ? -Math.round(window.innerHeight * 1.12) : '-112vh';

  return (
    <>
      <div
        className="fixed inset-0 z-[100]"
        role="status"
        aria-live="polite"
        aria-label="Loading"
      >
        <motion.div
          className="absolute inset-0 overflow-hidden bg-paper"
          initial={false}
          animate={{ y: lifting ? liftY : 0 }}
          transition={{
            duration: liftMs / 1000,
            ease: EASE_OUT,
          }}
        >
          <div className="absolute inset-0 surface-grain" aria-hidden="true" />

          {!mobile ? (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cobalt"
              initial={{ clipPath: 'circle(0% at 50% 50%)' }}
              animate={{ clipPath: 'circle(150% at 50% 50%)' }}
              transition={{
                delay: WASH_AT_S,
                duration: WASH_MS / 1000,
                ease: EASE_WASH,
              }}
            />
          ) : null}

          {/* Stage sized for the coin + tip-pulse expand (1.75×). */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative h-[17.5rem] w-[17.5rem] md:h-[19.25rem] md:w-[19.25rem]">
              <IntroK hide={flying} mobile={mobile} />
            </div>
          </div>
        </motion.div>

        <span className="sr-only">Loading portfolio</span>
      </div>

      {flying && flyFrom && flyTo
        ? createPortal(<FlyingK from={flyFrom} to={flyTo} />, document.body)
        : null}
    </>
  );
}
