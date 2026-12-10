import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { motion, useMotionValue, useReducedMotion } from 'framer-motion';

import {
  ARTBOARD_VIEW_H,
  ARTBOARD_W,
  ARTBOARD_Y_MIN,
  HIKE_FULL_PATH_D,
} from './pathData';
import { Topo } from './Topo';
import {
  pathVisitNearest,
  photoCenter,
  trailPhotoById,
  TRAIL_TRIP_MARKERS,
  TRIP_CARD_CLASS,
} from './trips';
import { TripIcons } from './TripIcon';
import { useScrollTick } from './useScrollTick';

/** Cobalt hike stroke — only the traveled segment is drawn. */
const HIKE_STROKE = 6;
const MARKER_SIZE = 22;
const SNAKE_KEY_WEIGHT = 0.55;
/** Tip stays within this many px of the viewport’s vertical center. */
const VERTICAL_BAND_PX = 200;

type Sample = { len: number; x: number; y: number; key: number };
type TripAnchor = { x: number; y: number; len: number };
type DebugReadout = { n: number; artboardX: number; artboardY: number };

function clamp01(v: number) {
  return Math.min(Math.max(v, 0), 1);
}

function advanceSeekKey(key: number, dy: number, ds: number) {
  const down = Math.max(dy, 0);
  return key + down + SNAKE_KEY_WEIGHT * Math.max(0, ds - down);
}

function truncateSamplesToLen(pts: Sample[], drawLen: number): string {
  if (!(drawLen > 0) || pts.length === 0) return '';
  const parts: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    const s = pts[i];
    if (s.len <= drawLen + 1e-4) {
      parts.push(
        `${parts.length ? 'L' : 'M'}${s.x.toFixed(2)} ${s.y.toFixed(2)}`,
      );
      continue;
    }
    if (i > 0) {
      const a = pts[i - 1];
      const t = clamp01((drawLen - a.len) / (s.len - a.len || 1));
      const x = a.x + t * (s.x - a.x);
      const y = a.y + t * (s.y - a.y);
      parts.push(
        `${parts.length ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`,
      );
    }
    break;
  }
  return parts.join('');
}

/**
 * Sandbox map: topo + real GPS spine only. No work cards, hero, or footer chrome.
 * Cobalt hike draws on scroll with the tip. Debug pill stays on.
 */
export function HikeMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  /** Tip wrapper — positioned imperatively with the stroke so they stay locked. */
  const tipRef = useRef<HTMLDivElement>(null);
  const samples = useRef<Sample[]>([]);
  const tripAnchors = useRef<TripAnchor[]>([]);
  const pathLen = useRef(0);
  const scaleRef = useRef(1);
  const viewport = useRef({ top: 0, height: 900, scrollTop: 0 });
  const [len, setLen] = useState(0);
  const [tripReached, setTripReached] = useState(() =>
    TRAIL_TRIP_MARKERS.map(() => false),
  );
  const activeTripIndex = useMemo(() => {
    let last = -1;
    for (let i = 0; i < tripReached.length; i++) {
      if (tripReached[i]) last = i;
    }
    return last;
  }, [tripReached]);
  const [debug, setDebug] = useState<DebugReadout | null>(null);
  const [copied, setCopied] = useState(false);
  const reduceMotion = useReducedMotion();
  const dotX = useMotionValue(0);
  const dotY = useMotionValue(0);
  /** Drawn hike fraction — reapplied after React commits so stroke can't lag the tip. */
  const drawProgressRef = useRef(0);
  const fullPathDRef = useRef(HIKE_FULL_PATH_D);

  const applyDrawProgress = useCallback((progress: number) => {
    drawProgressRef.current = clamp01(progress);
    const path = pathRef.current;
    if (!path) return;
    // Safari ignores dash paint — truncate `d` to the revealed length.
    const total = pathLen.current || 0;
    const p = drawProgressRef.current;
    path.style.removeProperty('stroke-dasharray');
    path.style.removeProperty('stroke-dashoffset');
    path.removeAttribute('stroke-dasharray');
    path.removeAttribute('stroke-dashoffset');
    path.removeAttribute('pathLength');
    if (!(total > 0) || p <= 0 || samples.current.length === 0) {
      path.style.opacity = '0';
      path.removeAttribute('d');
      return;
    }
    const trunc = truncateSamplesToLen(samples.current, p * total);
    if (!trunc) {
      path.style.opacity = '0';
      path.removeAttribute('d');
      return;
    }
    path.setAttribute('d', trunc);
    path.style.opacity = '';
  }, []);

  useLayoutEffect(() => {
    applyDrawProgress(drawProgressRef.current);
  });

  const measure = useCallback(() => {
    const c = containerRef.current;
    const path = pathRef.current;
    if (!c || !path) return;

    const width = c.getBoundingClientRect().width;
    const scale = width / ARTBOARD_W;
    scaleRef.current = scale;

    fullPathDRef.current = HIKE_FULL_PATH_D;
    path.setAttribute('d', HIKE_FULL_PATH_D);
    const total = path.getTotalLength();
    pathLen.current = total;
    setLen(total);

    const step = Math.max(total / 1000, 2);
    const pts: Sample[] = [];
    for (let dist = 0; dist <= total; dist += step) {
      const p = path.getPointAtLength(dist);
      if (!pts.length) {
        pts.push({ len: dist, x: p.x, y: p.y, key: 0 });
      } else {
        const prev = pts[pts.length - 1];
        pts.push({
          len: dist,
          x: p.x,
          y: p.y,
          key: advanceSeekKey(prev.key, p.y - prev.y, dist - prev.len),
        });
      }
    }
    const end = path.getPointAtLength(total);
    const prev = pts[pts.length - 1];
    if (!prev || prev.len < total) {
      pts.push({
        len: total,
        x: end.x,
        y: end.y,
        key: prev
          ? advanceSeekKey(prev.key, end.y - prev.y, total - prev.len)
          : 0,
      });
    }
    samples.current = pts;
    applyDrawProgress(drawProgressRef.current);

    const pathEnd = pts[pts.length - 1];
    tripAnchors.current = TRAIL_TRIP_MARKERS.map((marker) => {
      if (marker.id === 'sandfly' && pathEnd) {
        return { x: pathEnd.x, y: pathEnd.y, len: pathEnd.len };
      }
      const photo = trailPhotoById(marker.photo);
      if (!photo || !pts.length) return { x: 0, y: 0, len: 0 };
      const { x: px, y: py } = photoCenter(photo);
      return pathVisitNearest(pts, px, py, marker.pass ?? 1);
    });
  }, [applyDrawProgress]);

  const update = useCallback(() => {
    const c = containerRef.current;
    const path = pathRef.current;
    const pts = samples.current;
    if (!c || !path || !pts.length) return;

    const { top, height, scrollTop } = viewport.current;
    const mid = top + height * 0.5;
    const scale = scaleRef.current;
    const cr = c.getBoundingClientRect();
    const targetLocal = mid - cr.top;
    const first = pts[0];
    const last = pts[pts.length - 1];

    const midSeekY = ARTBOARD_Y_MIN + targetLocal / scale;
    const midAtTop = height * 0.5 - (cr.top - top + scrollTop);
    const firstLocalY = (first.y - ARTBOARD_Y_MIN) * scale;
    const introPx = Math.max(midAtTop - firstLocalY, 1);
    const introT = clamp01(scrollTop / introPx);
    const seekY = first.y + introT * (midSeekY - first.y);

    const ySpan = last.y - first.y || 1;
    const yT = clamp01((seekY - first.y) / ySpan);
    const targetKey = first.key + yT * (last.key - first.key);

    let best = first;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].key >= targetKey) {
        const a = pts[i - 1];
        const b = pts[i];
        const t = clamp01((targetKey - a.key) / (b.key - a.key || 1));
        best = {
          len: a.len + t * (b.len - a.len),
          x: a.x + t * (b.x - a.x),
          y: a.y + t * (b.y - a.y),
          key: targetKey,
        };
        break;
      }
      best = pts[i];
    }
    if (targetKey <= first.key) best = first;
    if (targetKey >= last.key) best = last;

    // Keep the tip inside the vertical band around viewport mid (map stays put).
    const midLocalY = mid - cr.top;
    const bandLo = midLocalY - VERTICAL_BAND_PX;
    const bandHi = midLocalY + VERTICAL_BAND_PX;
    const localYOf = (y: number) => (y - ARTBOARD_Y_MIN) * scale;
    const tipLocalY = localYOf(best.y);
    if (tipLocalY < bandLo || tipLocalY > bandHi) {
      const targetLocal = tipLocalY < bandLo ? bandLo : bandHi;
      const targetArtY = ARTBOARD_Y_MIN + targetLocal / scale;
      let nearest = best;
      let nearestD = Infinity;
      for (const s of pts) {
        const ly = localYOf(s.y);
        if (ly < bandLo || ly > bandHi) continue;
        // Prefer in-band samples close in path length to the key-based tip.
        const d = Math.abs(s.len - best.len) + Math.abs(s.y - targetArtY) * 0.25;
        if (d < nearestD) {
          nearestD = d;
          nearest = s;
        }
      }
      if (nearestD < Infinity) best = nearest;
    }

    const total = pathLen.current;
    // Tip at best.len; stroke geometric end inset so round-cap paint meets the tip.
    const drawLen =
      total > 0 ? Math.max(0, Math.min(best.len - HIKE_STROKE / 2, total)) : 0;
    const progress = total > 0 ? drawLen / total : 0;
    applyDrawProgress(progress);

    const tip = path.getPointAtLength(Math.min(best.len, total));
    const svg = path.ownerSVGElement;
    const ctm = path.getScreenCTM();
    let localX = tip.x * scale;
    let localY = (tip.y - ARTBOARD_Y_MIN) * scale;
    if (svg && ctm) {
      const pt = svg.createSVGPoint();
      pt.x = tip.x;
      pt.y = tip.y;
      const sp = pt.matrixTransform(ctm);
      localX = sp.x - cr.left;
      localY = sp.y - cr.top;
    }
    if (tipRef.current) {
      tipRef.current.style.transform = `translate3d(${localX}px, ${localY}px, 0)`;
    }
    dotX.set(localX);
    dotY.set(localY);

    setTripReached(TRAIL_TRIP_MARKERS.map((_, i) => best.len + 1 >= tripAnchors.current[i]?.len));
    setDebug({
      n: Math.round((total > 0 ? best.len / total : 0) * 1000),
      artboardX: Math.round(tip.x),
      artboardY: Math.round(tip.y),
    });
  }, [applyDrawProgress, dotX, dotY]);

  useScrollTick(containerRef, (viewportTop, viewportHeight, scrollTop) => {
    viewport.current = { top: viewportTop, height: viewportHeight, scrollTop };
    update();
  });

  useEffect(() => {
    measure();
    update();
    const onResize = () => {
      measure();
      update();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measure, update]);

  const copyDebug = useCallback(() => {
    if (!debug) return;
    const text = JSON.stringify(debug);
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    });
  }, [debug]);

  return (
    <>
    <div
      ref={containerRef}
      className="relative mx-auto w-full max-w-[1920px] [aspect-ratio:1939.2/9020]"
    >
      <button
        type="button"
        onClick={copyDebug}
        className="sticky top-4 z-50 mx-auto mb-2 flex w-fit items-center gap-2 rounded-full bg-ink px-4 py-2 font-mono text-[12px] leading-none text-paper shadow-[0px_4px_8px_rgba(19,27,61,0.16)] hover:bg-ink/90"
        title="Click to copy current path point"
      >
        <span>DEBUG</span>
        <span className="tabular-nums text-[14px] font-bold">
          {debug ? debug.n : '—'}
        </span>
        {debug && (
          <span className="opacity-70">
            · {debug.artboardX},{debug.artboardY}
          </span>
        )}
        <span className="opacity-50">{copied ? 'copied' : 'click to copy'}</span>
      </button>

      <div className="absolute inset-0">
        {/* Same artboard box as the path — keeps topo locked under GPS on resize. */}
        <Topo />
        <svg
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
          viewBox={`0 ${ARTBOARD_Y_MIN} ${ARTBOARD_W} ${ARTBOARD_VIEW_H}`}
          fill="none"
          aria-hidden="true"
        >
          <path
            ref={pathRef}
            stroke="#2F48D8"
            strokeWidth={HIKE_STROKE}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ opacity: len > 0 ? undefined : 0 }}
          />
        </svg>

        {/* Trip easter eggs — path dots stick; only the latest placard is visible. */}
        {len > 0 &&
          TRAIL_TRIP_MARKERS.map((marker, fullIndex) => {
              const anchor = tripAnchors.current[fullIndex];
              if (!anchor) return null;
              const reached = tripReached[fullIndex];
              const showPlacard = fullIndex === activeTripIndex;
              const labelOnLeft = marker.side === 'left';
              const showDot = marker.dot !== false;
              const atFinish = marker.id === 'sandfly';
              const labelGap = MARKER_SIZE / 2 + HIKE_STROKE + 10;
              const placardEase = [0.23, 1, 0.32, 1] as const;
              return (
                <motion.div
                  key={marker.id}
                  aria-hidden="true"
                  className={
                    atFinish
                      ? 'pointer-events-none absolute left-0 top-0 z-[25]'
                      : 'pointer-events-none absolute z-[25] -translate-x-1/2 -translate-y-1/2'
                  }
                  style={
                    atFinish
                      ? { x: dotX, y: dotY }
                      : {
                          left: `${(anchor.x / ARTBOARD_W) * 100}%`,
                          top: `${((anchor.y - ARTBOARD_Y_MIN) / ARTBOARD_VIEW_H) * 100}%`,
                        }
                  }
                >
                  <div
                    className="relative flex items-center justify-center"
                    style={{
                      pointerEvents: 'none',
                      width: MARKER_SIZE,
                      height: MARKER_SIZE,
                      ...(atFinish
                        ? {
                            marginLeft: -MARKER_SIZE / 2,
                            marginTop: -MARKER_SIZE / 2,
                          }
                        : null),
                    }}
                  >
                    {showDot ? (
                      <motion.span
                        className="block size-full shrink-0 rounded-full bg-cobalt"
                        initial={false}
                        animate={
                          reached
                            ? { opacity: 1, scale: 1 }
                            : { opacity: 0, scale: 0.85 }
                        }
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { duration: 0.45, ease: placardEase }
                        }
                      />
                    ) : null}
                    <motion.span
                      className={`${TRIP_CARD_CLASS} absolute top-1/2 -translate-y-1/2 text-left max-md:hidden ${
                        labelOnLeft ? 'right-full' : 'left-full'
                      } ${
                        marker.title && marker.body
                          ? 'flex-col items-start gap-[2px]'
                          : 'flex-row items-start gap-[5px]'
                      }`}
                      style={
                        labelOnLeft
                          ? { marginRight: labelGap }
                          : { marginLeft: labelGap }
                      }
                      initial={false}
                      animate={
                        showPlacard
                          ? { opacity: 1, scale: 1, y: '-50%' }
                          : { opacity: 0, scale: 0.985, y: '-50%' }
                      }
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : showPlacard
                            ? { duration: 0.9, ease: placardEase }
                            : { duration: 0.75, ease: placardEase }
                      }
                    >
                      {marker.title && marker.body ? (
                        <>
                          <span className="inline-flex items-start gap-[5px]">
                            <TripIcons names={marker.icons} />
                            <span className="font-bold">{marker.title}</span>
                          </span>
                          <span className="font-normal">{marker.body}</span>
                        </>
                      ) : (
                        <>
                          <TripIcons names={marker.icons} />
                          <span className="min-w-0">
                            {marker.title ? (
                              <span className="font-bold">{marker.title}</span>
                            ) : null}
                            {marker.body ? (
                              <span className="font-normal">{marker.body}</span>
                            ) : null}
                          </span>
                        </>
                      )}
                    </motion.span>
                  </div>
                </motion.div>
              );
            })}

        {len > 0 && (
          <div
            ref={tipRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-30 will-change-transform"
          >
            {!reduceMotion && (
              <motion.div
                className="absolute rounded-full bg-cobalt"
                style={{
                  width: MARKER_SIZE,
                  height: MARKER_SIZE,
                  left: -MARKER_SIZE / 2,
                  top: -MARKER_SIZE / 2,
                }}
                initial={{ scale: 1, opacity: 0.32 }}
                animate={{ scale: 1.28, opacity: 0 }}
                transition={{
                  duration: 1.6,
                  ease: [0.23, 1, 0.32, 1],
                  repeat: Infinity,
                  repeatDelay: 0.2,
                }}
              />
            )}
            <div
              className="relative rounded-full border-cobalt bg-paper"
              style={{
                width: MARKER_SIZE,
                height: MARKER_SIZE,
                marginLeft: -MARKER_SIZE / 2,
                marginTop: -MARKER_SIZE / 2,
                borderWidth: Math.max(2, Math.round(MARKER_SIZE * 0.18)),
              }}
            />
          </div>
        )}
      </div>
    </div>
    {/* Half-viewport runway so mid-seek can reach Sandfly Point at the path end. */}
    <div className="h-[50dvh] w-full shrink-0" aria-hidden="true" />
    </>
  );
}
