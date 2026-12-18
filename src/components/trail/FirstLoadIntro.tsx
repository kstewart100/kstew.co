import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';

import { TrailKBadge } from './TrailChrome';

const SESSION_KEY = 'kstew-trail-intro-seen';
/** Same mark as the nav badge — just larger in the center. */
const INTRO_BADGE_CLASS = 'h-40 w-40 md:h-[11rem] md:w-[11rem]';
/**
 * Desktop: coin → type line → settle → cobalt wash → fly to header → curtain lift.
 * Mobile: coin → type line → settle → wait for load → curtain lifts up (no wash / fly).
 */
/** Cobalt flood after the typed line settles (desktop only). */
const WASH_MS = 920;
/** Hold the full cobalt field, then start the header handoff (desktop). */
const WASH_HOLD_MS = 850;
/** K flies to the header badge (ring fades), then the cobalt curtain lifts. */
const HAND_MS = 1100;
const LIFT_MS = 1200;
/** Mobile curtain — a touch longer so the rise reads soft, not abrupt. */
const MOBILE_LIFT_MS = 1280;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** Soft ease-in-out so the paper accelerates gently, then settles off-screen. */
const EASE_MOBILE_LIFT = [0.45, 0.05, 0.2, 1] as const;
const EASE_WASH = [0.22, 1, 0.36, 1] as const;

const MOBILE_MQ = '(max-width: 767px)';
const NAME_TEXT = 'Kyle Stewart';
const ROLE_TEXT = 'Senior Content Designer';
const TYPE_LINE = `${NAME_TEXT} ${ROLE_TEXT}`;
/** Ratio of intro type size (1.05rem) to header title size (1rem). */
const TITLE_FLY_SCALE = 1.05;
/** Brief beat on the coin before the first character. */
const TYPE_AT_MS = 100;
/** Per-character pace (~1.8s for the full line). */
const TYPE_CHAR_MS = 50;
/** Hold after the last glyph so the line can be read before wash / curtain. */
const TYPE_SETTLE_MS = 1600;
/** Locked type slot height — keeps the coin from bumping when the 2nd line appears. */
const TYPE_SLOT_CLASS =
  'h-[2.85rem] w-full max-w-[18rem] shrink-0 text-center font-heading text-[1.05rem] font-medium leading-[1.35] tracking-[-0.02em]';

type IntroPhase = 'idle' | 'play' | 'handoff' | 'lift' | 'done';

type FlyRect = { left: number; top: number; size: number };
type BoxRect = { left: number; top: number; width: number; height: number };
type TitleFlyRects = {
  nameFrom: BoxRect;
  nameTo: BoxRect;
  roleFrom: BoxRect;
  roleTo: BoxRect;
  sepTo: BoxRect;
};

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

/** True when the intro will type — parent should defer Trail mount until then. */
export function shouldDeferTrailForIntro(): boolean {
  return shouldPlayIntro();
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

function readBoxRect(el: Element | null): BoxRect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return null;
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
  };
}

function setMobileIntroClass(on: boolean) {
  document.documentElement.classList.toggle('trail-intro-mobile', on);
}

function IntroK({ hide = false, mobile = false }: { hide?: boolean; mobile?: boolean }) {
  const reduceMotion = prefersReducedMotion();

  return (
    <div
      className="relative"
      style={{ visibility: hide ? 'hidden' : 'visible' }}
    >
      <div data-intro-k-coin="" className="relative">
        {/*
          CSS pulse (not Framer): Trail mount after typing blocks the main thread
          for ~3s and freezes JS-driven motion. Compositor CSS keeps the beat alive.
        */}
        {!reduceMotion && !hide ? (
          <div
            aria-hidden="true"
            className={`trail-intro-coin-pulse ${
              mobile ? 'trail-intro-coin-pulse--mobile' : 'trail-intro-coin-pulse--desktop'
            }`}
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

/** Types the title line under the intro coin (mobile + desktop). */
function IntroTypeLine({
  active,
  onDone,
  inverted = false,
  hide = false,
}: {
  /** When false (finished / curtain lift), hold the full line — don’t restart. */
  active: boolean;
  onDone: () => void;
  /** Desktop wash: paper type on cobalt so the line stays readable. */
  inverted?: boolean;
  /** Hidden once FlyingTitle takes over during handoff (keeps slot height). */
  hide?: boolean;
}) {
  // ?intro=1 still typewrites even when OS Reduce Motion is on (QA override).
  const reduceMotion = prefersReducedMotion() && !introQuery().force;
  const [text, setText] = useState(() =>
    reduceMotion || !active ? TYPE_LINE : '',
  );
  const doneRef = useRef(reduceMotion || !active);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    // Lift / hold: keep the full line visible; never restart a finished run.
    if (!active || doneRef.current) {
      setText(TYPE_LINE);
      return undefined;
    }

    if (reduceMotion) {
      doneRef.current = true;
      setText(TYPE_LINE);
      onDoneRef.current();
      return undefined;
    }

    let i = 0;
    let intervalId = 0;
    let cancelled = false;
    let typingOrigin = 0;
    const finish = () => {
      if (cancelled || doneRef.current) return;
      doneRef.current = true;
      setText(TYPE_LINE);
      onDoneRef.current();
    };

    // Wall-clock catch-up: if a tick is delayed, advance to the intended glyph
    // instead of dripping one char per late interval.
    const startId = window.setTimeout(() => {
      if (cancelled) return;
      typingOrigin = performance.now();
      i = 1;
      setText(TYPE_LINE.slice(0, 1));
      intervalId = window.setInterval(() => {
        if (cancelled) return;
        const now = performance.now();
        const target = Math.min(
          TYPE_LINE.length,
          1 + Math.floor((now - typingOrigin) / TYPE_CHAR_MS),
        );
        if (target === i) return;
        i = target;
        if (i >= TYPE_LINE.length) {
          window.clearInterval(intervalId);
          finish();
          return;
        }
        setText(TYPE_LINE.slice(0, i));
      }, TYPE_CHAR_MS);
    }, TYPE_AT_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(startId);
      window.clearInterval(intervalId);
    };
  }, [active, reduceMotion]);

  // Break after the name once we've typed into the title.
  const splitAt =
    text.startsWith(NAME_TEXT) && text.length > NAME_TEXT.length
      ? NAME_TEXT.length
      : -1;
  const first = splitAt >= 0 ? text.slice(0, splitAt) : text;
  const second = splitAt >= 0 ? text.slice(splitAt).trimStart() : '';

  return (
    <p
      className={`${TYPE_SLOT_CLASS} ${inverted ? 'text-paper' : 'text-cobalt'}`}
      aria-hidden={text.length === 0}
      style={{ visibility: hide ? 'hidden' : 'visible' }}
    >
      <span data-intro-name-source="" className="inline-block font-bold">
        {first}
      </span>
      {second ? (
        <>
          <br />
          <span data-intro-role-source="" className="inline-block">
            {second}
          </span>
        </>
      ) : null}
    </p>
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

const FLY_TITLE_TEXT_CLASS =
  'pointer-events-none fixed whitespace-nowrap font-heading text-base font-medium leading-[1.3] tracking-[-0.01em] text-paper antialiased';

/**
 * Fixed-position name + role that FLIP from the stacked center intro into the
 * single-line header title (desktop ≥ lg), unfolding as the `|` fades in.
 */
function FlyingTitle({ rects }: { rects: TitleFlyRects }) {
  const { nameFrom, nameTo, roleFrom, roleTo, sepTo } = rects;
  const handSec = HAND_MS / 1000;
  const roleLagSec = 0.03;
  const flyTransition = { duration: handSec, ease: EASE_OUT };
  // Spread horizontally faster while lagging the role's rise slightly so the
  // two stacked lines never clip each other mid-flight and still land together.
  const spreadTransition = { duration: handSec * 0.55, ease: EASE_OUT };
  const nameTransition = {
    x: spreadTransition,
    y: flyTransition,
    scale: flyTransition,
  };
  const roleTransition = {
    x: spreadTransition,
    y: {
      delay: roleLagSec,
      duration: handSec - roleLagSec,
      ease: EASE_OUT,
    },
    scale: flyTransition,
  };

  const nameDx =
    nameFrom.left + nameFrom.width / 2 - (nameTo.left + nameTo.width / 2);
  const nameDy =
    nameFrom.top + nameFrom.height / 2 - (nameTo.top + nameTo.height / 2);

  const roleDx =
    roleFrom.left + roleFrom.width / 2 - (roleTo.left + roleTo.width / 2);
  const roleDy =
    roleFrom.top + roleFrom.height / 2 - (roleTo.top + roleTo.height / 2);

  return (
    <>
      <motion.span
        aria-hidden="true"
        className={`${FLY_TITLE_TEXT_CLASS} z-[110]`}
        initial={{ x: nameDx, y: nameDy, scale: TITLE_FLY_SCALE }}
        animate={{ x: 0, y: 0, scale: 1 }}
        transition={nameTransition}
        style={{
          left: nameTo.left,
          top: nameTo.top,
          width: nameTo.width,
          height: nameTo.height,
          transformOrigin: '50% 50%',
          willChange: 'transform',
        }}
      >
        {/* Cross-fade bold intro weight into medium header weight without a snap. */}
        <motion.span
          className="block"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={flyTransition}
        >
          {NAME_TEXT}
        </motion.span>
        <motion.span
          className="absolute inset-0 flex items-center justify-center whitespace-nowrap font-bold"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={flyTransition}
        >
          {NAME_TEXT}
        </motion.span>
      </motion.span>

      <motion.span
        aria-hidden="true"
        className={`${FLY_TITLE_TEXT_CLASS} z-[110]`}
        initial={{ opacity: 0, scaleY: 0.4 }}
        animate={{ opacity: 0.55, scaleY: 1 }}
        transition={{
          duration: handSec * 0.6,
          delay: handSec * 0.4,
          ease: EASE_OUT,
        }}
        style={{
          left: sepTo.left,
          top: sepTo.top,
          width: sepTo.width,
          height: sepTo.height,
          transformOrigin: '50% 50%',
          willChange: 'transform, opacity',
        }}
      >
        |
      </motion.span>

      <motion.span
        aria-hidden="true"
        className={`${FLY_TITLE_TEXT_CLASS} z-[110]`}
        initial={{ x: roleDx, y: roleDy, scale: TITLE_FLY_SCALE }}
        animate={{ x: 0, y: 0, scale: 1 }}
        transition={roleTransition}
        style={{
          left: roleTo.left,
          top: roleTo.top,
          width: roleTo.width,
          height: roleTo.height,
          transformOrigin: '50% 50%',
          willChange: 'transform',
        }}
      >
        {ROLE_TEXT}
      </motion.span>
    </>
  );
}

type FirstLoadIntroProps = {
  onComplete?: () => void;
  /**
   * Mobile: parent mounts the heavy trail under the curtain after typing.
   * Lift waits until this is true so Trail mount can’t starve the typewriter.
   */
  contentReady?: boolean;
  /** Mobile: ask the parent to mount Trail once typing has finished (or skip-path). */
  onRequestContent?: () => void;
};

/**
 * First-visit homepage intro.
 * Desktop: coin → type title → settle → cobalt wash → fly to header → curtain lift.
 * Mobile: coin → type title → mount trail under curtain → curtain lifts up.
 * Skip with reduced motion; force with `?intro=1` (overrides Reduce Motion).
 * Note: `?hold=1` freezes after the typed line (before wash / curtain lift).
 *
 * index.html always shows a paper+K boot veil on `/` so slow phones never paint
 * the trail piece-by-piece under an empty root. This component clears that veil.
 */
export function FirstLoadIntro({
  onComplete,
  contentReady = true,
  onRequestContent,
}: FirstLoadIntroProps) {
  const [mobile] = useState(() => isMobileIntro());
  const [fullIntro] = useState(() => shouldPlayIntro());
  const [phase, setPhase] = useState<IntroPhase>(() => {
    // Mobile always runs a curtain (full intro or short reveal) so the boot
    // veil never pops off. Desktop skip clears immediately.
    let initial: IntroPhase = 'done';
    if (fullIntro) {
      document.documentElement.classList.add('trail-intro-lock');
      document.documentElement.classList.add('trail-intro-has-type');
      if (isMobileIntro()) setMobileIntroClass(true);
      initial = 'play';
    } else if (isMobileIntro()) {
      document.documentElement.classList.add('trail-intro-lock');
      setMobileIntroClass(true);
      initial = 'play';
    }
    return initial;
  });
  const [flyFrom, setFlyFrom] = useState<FlyRect | null>(null);
  const [flyTo, setFlyTo] = useState<FlyRect | null>(null);
  const [titleFly, setTitleFly] = useState<TitleFlyRects | null>(null);
  /** Skip-path / reduced-motion: no typewriter wait. ?intro=1 still types. */
  const [typed, setTyped] = useState(() => {
    if (!fullIntro) return true;
    if (introQuery().force) return false;
    return prefersReducedMotion();
  });
  /** Desktop: cobalt wash starts after type settle. */
  const [washOn, setWashOn] = useState(false);
  /** Survives Strict Mode effect remounts so we only schedule the next beat once. */
  const handoffTimerRef = useRef<number | null>(null);
  const washArmedRef = useRef(false);
  const mobileLiftArmedRef = useRef(false);
  const contentRequestedRef = useRef(false);
  /** When typing finished — settle hold is measured from this. */
  const typedAtRef = useRef<number | null>(null);

  const onTyped = React.useCallback(() => {
    typedAtRef.current = Date.now();
    setTyped(true);
  }, []);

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
            'trail-intro-has-type',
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
    if (fullIntro) {
      document.documentElement.classList.add('trail-intro-has-type');
    }
    setMobileIntroClass(mobile);
    // Wait one frame so the intro overlay is painted, then drop the boot veil.
    const bootClear = window.requestAnimationFrame(() => {
      document.documentElement.classList.remove('trail-intro-booting');
    });

    // `?hold=1` freezes after the typed line (before wash / curtain).
    if (phase === 'play' && introQuery().hold) {
      return () => window.cancelAnimationFrame(bootClear);
    }

    return () => window.cancelAnimationFrame(bootClear);
  }, [phase, onComplete, mobile, fullIntro]);

  // Mount Trail only after typing — mounting during type stalls glyphs on both
  // mobile and desktop. CSS pulse covers the hold while Trail loads under the curtain.
  useEffect(() => {
    if (!typed) return;
    if (contentRequestedRef.current) return;
    contentRequestedRef.current = true;
    const kickoff = window.setTimeout(() => {
      onRequestContent?.();
    }, 48);
    return () => window.clearTimeout(kickoff);
  }, [typed, onRequestContent]);

  useEffect(() => {
    if (!mobile || phase !== 'play' || !typed) return;
    if (introQuery().hold) return;
    if (mobileLiftArmedRef.current) return;
    if (!contentReady) return;

    const typedAt = typedAtRef.current ?? Date.now();
    const remainingSettle = Math.max(0, typedAt + TYPE_SETTLE_MS - Date.now());
    const settle = window.setTimeout(() => {
      if (mobileLiftArmedRef.current) return;
      mobileLiftArmedRef.current = true;
      markIntroSeen();
      setPhase('lift');
    }, remainingSettle);
    return () => window.clearTimeout(settle);
  }, [mobile, phase, typed, contentReady]);

  // Desktop: after type + settle → wash → handoff (fly).
  useEffect(() => {
    if (mobile || !fullIntro || phase !== 'play' || !typed) return;
    if (introQuery().hold) return;
    if (washArmedRef.current) return;

    const typedAt = typedAtRef.current ?? Date.now();
    const remainingSettle = Math.max(0, typedAt + TYPE_SETTLE_MS - Date.now());
    const settle = window.setTimeout(() => {
      if (washArmedRef.current) return;
      washArmedRef.current = true;
      setWashOn(true);
      if (handoffTimerRef.current == null) {
        handoffTimerRef.current = window.setTimeout(() => {
          setPhase('handoff');
        }, WASH_MS + WASH_HOLD_MS);
      }
    }, remainingSettle);
    return () => window.clearTimeout(settle);
  }, [mobile, fullIntro, phase, typed]);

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

    const nameFrom = readBoxRect(
      document.querySelector('[data-intro-name-source]'),
    );
    const nameTo = readBoxRect(
      document.querySelector('[data-intro-name-target]'),
    );
    const roleFrom = readBoxRect(
      document.querySelector('[data-intro-role-source]'),
    );
    const roleTo = readBoxRect(
      document.querySelector('[data-intro-role-target]'),
    );
    const sepTo = readBoxRect(
      document.querySelector('[data-intro-sep-target]'),
    );

    if (nameFrom && nameTo && roleFrom && roleTo && sepTo) {
      setTitleFly({ nameFrom, nameTo, roleFrom, roleTo, sepTo });
    } else {
      setTitleFly(null);
    }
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
      setPhase('done');
    }, liftMs);
    return () => window.clearTimeout(doneAt);
  }, [phase, mobile, fullIntro]);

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
        'trail-intro-has-type',
      );
    },
    [],
  );

  if (phase === 'done' || phase === 'idle') return null;

  const handingOff = !mobile && (phase === 'handoff' || phase === 'lift');
  const lifting = phase === 'lift';
  const flying = Boolean(handingOff && flyFrom && flyTo);
  const titleFlying = Boolean(handingOff && titleFly);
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
          animate={
            mobile
              ? // Wipe upward: page is revealed from the bottom → top (curtain rises).
                { clipPath: lifting ? 'inset(0 0 100% 0)' : 'inset(0 0 0% 0)' }
              : { y: lifting ? liftY : 0 }
          }
          transition={{
            duration: liftMs / 1000,
            ease: mobile ? EASE_MOBILE_LIFT : EASE_OUT,
          }}
          style={{
            willChange: lifting ? (mobile ? 'clip-path' : 'transform') : undefined,
          }}
        >
          <div className="absolute inset-0 surface-grain" aria-hidden="true" />

          {!mobile ? (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cobalt"
              initial={false}
              animate={{
                clipPath:
                  washOn || handingOff
                    ? 'circle(150% at 50% 50%)'
                    : 'circle(0% at 50% 50%)',
              }}
              transition={{
                duration: WASH_MS / 1000,
                ease: EASE_WASH,
              }}
            />
          ) : null}

          <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
            {/* Fixed stack: type slot is always reserved so the coin doesn’t bump. */}
            <div className="flex w-full max-w-[18rem] flex-col items-center">
              <div className="relative size-40 md:size-[11rem]">
                <IntroK hide={flying} mobile={mobile} />
              </div>
              {fullIntro ? (
                <motion.div
                  className="mt-6 w-full shrink-0"
                  initial={false}
                  animate={{
                    opacity: !titleFlying && (handingOff || lifting) ? 0 : 1,
                  }}
                  transition={{
                    duration: (mobile ? 320 : HAND_MS) / 1000,
                    ease: EASE_OUT,
                  }}
                >
                  {phase === 'play' || phase === 'lift' || phase === 'handoff' ? (
                    <IntroTypeLine
                      active={phase === 'play' && !typed}
                      onDone={onTyped}
                      inverted={!mobile && (washOn || handingOff)}
                      hide={titleFlying}
                    />
                  ) : (
                    <div
                      className={`${TYPE_SLOT_CLASS} text-cobalt`}
                      aria-hidden="true"
                    />
                  )}
                </motion.div>
              ) : null}
            </div>
          </div>
        </motion.div>

        <span className="sr-only">Loading portfolio</span>
      </div>

      {flying && flyFrom && flyTo
        ? createPortal(<FlyingK from={flyFrom} to={flyTo} />, document.body)
        : null}
      {titleFlying && titleFly
        ? createPortal(<FlyingTitle rects={titleFly} />, document.body)
        : null}
    </>
  );
}
