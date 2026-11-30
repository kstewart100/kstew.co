import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  motionValue,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
} from 'framer-motion';

import { cardFillProgress, TRAIL_CARDS, WAYPOINTS } from './cards';
import {
  ARTBOARD_H,
  ARTBOARD_W,
  LEAD_IN_NORM,
  MILFORD_JOIN,
  MILFORD_JOIN_TANGENT,
  MILFORD_PATH_D,
  TRAIL_PATH_D,
  mergePathD,
} from './pathData';
import { TrailCard } from './TrailCard';
import { useScrollTick } from './useScrollTick';

/** Path distance past the hero edge while that edge blooms lime. */
const HERO_EDGE_RUN = 280;

/** Fallback hero-edge origin X (artboard) before the path is measured. */
const HERO_ORIGIN_FALLBACK_X = 720.5;

/** Fallback marker size until the Get out. period is measured (matches prior h-7 / border-4). */
const MARKER_SIZE_FALLBACK = 28;
const MARKER_BORDER_FALLBACK = 4;

/**
 * How much sideways / uphill arc length advances the scroll seek key.
 * 0 = pure Y tracking (teleports through snakes); 1 ≈ arc-length rate.
 */
const SNAKE_KEY_WEIGHT = 0.55;

export type Edges = {
  heroFill: MotionValue<number>;
  heroOrigin: MotionValue<number>;
  footerFill: MotionValue<number>;
  footerOrigin: MotionValue<number>;
  footerRef: React.RefObject<HTMLElement | null>;
  heroEdgeRef: React.RefObject<HTMLElement | null>;
  startRef: React.RefObject<HTMLElement | null>;
};

function clamp01(v: number) {
  return Math.min(Math.max(v, 0), 1);
}

type Sample = { len: number; x: number; y: number; key: number };
type Pt = { x: number; y: number };

/** Advance a monotonic seek key: full credit for downward Y, partial for snake arc. */
function advanceSeekKey(key: number, dy: number, ds: number) {
  const down = Math.max(dy, 0);
  return key + down + SNAKE_KEY_WEIGHT * Math.max(0, ds - down);
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return desktop;
}

/** Fit the S-curve lead-in from the Get out. period to the Milford join. */
function fitLeadIn(from: Pt, to: Pt): Pt[] {
  return LEAD_IN_NORM.map(({ t, u }) => ({
    x: to.x + (from.x - to.x) * u,
    y: from.y + (to.y - from.y) * t,
  }));
}

/**
 * Pull the last stretch of the lead-in onto the Milford departure line so the
 * S-curve and track meet as one continuous stroke (no corner at the join).
 */
function alignLeadInToJoin(pts: Pt[]): Pt[] {
  const next = MILFORD_JOIN_TANGENT[0];
  const dx = next.x - MILFORD_JOIN.x;
  const dy = next.y - MILFORD_JOIN.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const out = pts.map((p) => ({ ...p }));
  const blendFrom = Math.max(0, out.length - 6);
  for (let i = blendFrom; i < out.length - 1; i++) {
    const t = (i - blendFrom) / (out.length - 1 - blendFrom || 1);
    const back = (out.length - 1 - i) * (len * 0.85);
    const onLine = {
      x: MILFORD_JOIN.x - ux * back,
      y: MILFORD_JOIN.y - uy * back,
    };
    out[i] = {
      x: out[i].x * (1 - t) + onLine.x * t,
      y: out[i].y * (1 - t) + onLine.y * t,
    };
  }
  out[out.length - 1] = { x: MILFORD_JOIN.x, y: MILFORD_JOIN.y };
  return out;
}

/** Catmull-Rom through `pts`. Optional `phantomTail` only shapes the end tangent. */
function catmullToPath(pts: Pt[], phantomTail: readonly Pt[] = []): string {
  if (pts.length < 2) return '';
  const all = phantomTail.length ? [...pts, ...phantomTail] : pts;
  const parts = [`M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = all[i > 0 ? i - 1 : i];
    const p1 = all[i];
    const p2 = all[i + 1];
    const p3 = all[i + 2] ?? all[i + 1];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    parts.push(
      `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    );
  }
  return parts.join(' ');
}

function leadInPath(from: Pt): string {
  return catmullToPath(alignLeadInToJoin(fitLeadIn(from, MILFORD_JOIN)), MILFORD_JOIN_TANGENT);
}

/**
 * Figma Milford spine + spurs (Route 6068:387). Marker rides the track near mid-viewport;
 * lime follows behind; every card fills cobalt via the same cardFillProgress pattern.
 */
export function Trail({ edges }: { edges: Edges }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const limeRef = useRef<SVGPathElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const samples = useRef<Sample[]>([]);
  const pathLen = useRef(0);
  const heroCross = useRef<number | null>(null);
  const scaleRef = useRef(1);
  const viewport = useRef({ top: 0, height: 900, scrollTop: 0 });
  const [len, setLen] = useState(0);
  const [pathD, setPathD] = useState(TRAIL_PATH_D);
  /** Match the movable marker to the stationary Get out. period (px). */
  const [markerSize, setMarkerSize] = useState(MARKER_SIZE_FALLBACK);
  const [markerBorder, setMarkerBorder] = useState(MARKER_BORDER_FALLBACK);
  const isDesktop = useIsDesktop();

  const dotX = useMotionValue(0);
  const dotY = useMotionValue(0);
  const fills = useMemo(() => TRAIL_CARDS.map(() => motionValue(0)), []);
  const reduceMotion = useReducedMotion();

  const measure = useCallback(() => {
    const c = containerRef.current;
    const path = pathRef.current;
    if (!c) return;

    const width = c.getBoundingClientRect().width;
    const scale = width / ARTBOARD_W;
    scaleRef.current = scale;
    const cr = c.getBoundingClientRect();

    // Build path: S-curve from period → Milford join, then Milford Track
    let d = TRAIL_PATH_D;
    const startEl = edges.startRef.current;
    if (startEl && isDesktop) {
      const s = startEl.getBoundingClientRect();
      const size = Math.round(Math.max(s.width, s.height));
      const border =
        Math.round(parseFloat(getComputedStyle(startEl).borderTopWidth) * 10) / 10 ||
        MARKER_BORDER_FALLBACK;
      setMarkerSize((prev) => (prev === size ? prev : size));
      setMarkerBorder((prev) => (prev === border ? prev : border));
      const from = {
        x: (s.left + s.width / 2 - cr.left) / scale,
        y: (s.top + s.height / 2 - cr.top) / scale,
      };
      d = mergePathD(leadInPath(from), MILFORD_PATH_D);
    }
    setPathD(d);

    if (!path || !isDesktop) {
      pathLen.current = 0;
      setLen(0);
      samples.current = [];
      heroCross.current = null;
      edges.heroOrigin.set((HERO_ORIGIN_FALLBACK_X * scale) / Math.max(width, 1));
      edges.footerOrigin.set((WAYPOINTS.finish.x * scale) / Math.max(width, 1));
      return;
    }

    // Path `d` updates async via state — sample after paint using the string we just built
    path.setAttribute('d', d);
    const total = path.getTotalLength();
    pathLen.current = total;
    setLen(total);

    const step = Math.max(total / 800, 2);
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

    const edgeEl = edges.heroEdgeRef.current;
    const edgeYArtboard = edgeEl
      ? (edgeEl.getBoundingClientRect().top + edgeEl.offsetHeight / 2 - cr.top) / scale
      : 0;

    let cross: Sample | null = null;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i - 1].y < edgeYArtboard && pts[i].y >= edgeYArtboard) {
        const t =
          (edgeYArtboard - pts[i - 1].y) / (pts[i].y - pts[i - 1].y || 1);
        cross = {
          len: pts[i - 1].len + t * (pts[i].len - pts[i - 1].len),
          x: pts[i - 1].x + t * (pts[i].x - pts[i - 1].x),
          y: edgeYArtboard,
          key: pts[i - 1].key + t * (pts[i].key - pts[i - 1].key),
        };
        break;
      }
    }
    heroCross.current = cross ? cross.len : null;

    const page = c.parentElement?.getBoundingClientRect() ?? cr;
    edges.heroOrigin.set(
      (cr.left - page.left + (cross ? cross.x : HERO_ORIGIN_FALLBACK_X) * scale) / page.width,
    );
    edges.footerOrigin.set(
      (cr.left - page.left + WAYPOINTS.finish.x * scale) / page.width,
    );
  }, [edges, isDesktop]);

  const update = useCallback(() => {
    const c = containerRef.current;
    if (!c) return;

    const { top, height } = viewport.current;
    const mid = top + height * 0.5;

    const pts = samples.current;
    if (!isDesktop || !pts.length) {
      // Same pattern: fill from pointer Y (mid stands in) through each card box.
      TRAIL_CARDS.forEach((_, i) => {
        const el = cardEls.current[i];
        if (!el) return;
        const r = el.getBoundingClientRect();
        fills[i].set(cardFillProgress(mid, r.top, r.bottom));
      });
      const cr = c.getBoundingClientRect();
      edges.heroFill.set(clamp01((mid - cr.top) / Math.max(height * 0.35, 1)));
      const run = (edges.footerRef.current?.offsetHeight ?? 0) - height * 0.5;
      edges.footerFill.set(
        run > 24
          ? clamp01((mid - (cr.bottom - height * 0.15)) / run)
          : cr.bottom - top <= mid
            ? 1
            : 0,
      );
      return;
    }

    const scale = scaleRef.current;
    const crNow = c.getBoundingClientRect();
    const { scrollTop } = viewport.current;
    const targetLocal = mid - crNow.top;
    const first = pts[0];
    const last = pts[pts.length - 1];
    // Mid-viewport path Y, and the (constant) mid Y at scrollTop=0.
    const midSeekY = targetLocal / scale;
    const midAtTop = height * 0.5 - (crNow.top - top + scrollTop);
    // Start on the Get out. period; catch up to mid-tracking over the intro scroll gap.
    const introPx = Math.max(midAtTop - first.y * scale, 1);
    const introT = clamp01(scrollTop / introPx);
    const seekY = first.y + introT * (midSeekY - first.y);

    // Map viewport Y through the path's Y span onto the monotonic seek key so
    // sideways / uphill snakes consume scroll instead of teleporting the marker.
    const ySpan = last.y - first.y || 1;
    const yT = clamp01((seekY - first.y) / ySpan);
    const targetKey = first.key + yT * (last.key - first.key);

    let best = first;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].key >= targetKey) {
        const a = pts[i - 1];
        const b = pts[i];
        const t = (targetKey - a.key) / (b.key - a.key || 1);
        const clamped = clamp01(t);
        best = {
          len: a.len + clamped * (b.len - a.len),
          x: a.x + clamped * (b.x - a.x),
          y: a.y + clamped * (b.y - a.y),
          key: targetKey,
        };
        break;
      }
      best = pts[i];
    }

    if (targetKey <= first.key) best = first;
    if (targetKey >= last.key) best = last;

    const total = pathLen.current;
    const progress = total > 0 ? best.len / total : 0;

    // Position the marker from the SVG CTM so it shares the lime tip's screen transform.
    const path = pathRef.current;
    let pointerScreenY = crNow.top + best.y * scale;
    if (path) {
      const tip = path.getPointAtLength(Math.min(best.len, total));
      const svg = path.ownerSVGElement;
      const ctm = path.getScreenCTM();
      if (svg && ctm) {
        const pt = svg.createSVGPoint();
        pt.x = tip.x;
        pt.y = tip.y;
        const sp = pt.matrixTransform(ctm);
        dotX.set(sp.x - crNow.left);
        dotY.set(sp.y - crNow.top);
        pointerScreenY = sp.y;
      } else {
        dotX.set(best.x * scale);
        dotY.set(best.y * scale);
      }
    } else {
      dotX.set(best.x * scale);
      dotY.set(best.y * scale);
    }

    // Fill tracks the pointer's center Y through each card's screen box (same for all).
    TRAIL_CARDS.forEach((_, i) => {
      const el = cardEls.current[i];
      if (!el) return;
      const r = el.getBoundingClientRect();
      fills[i].set(cardFillProgress(pointerScreenY, r.top, r.bottom));
    });

    // Lime = traveled portion (covers cobalt underneath so no blue fringe).
    const lime = limeRef.current;
    if (lime) lime.setAttribute('stroke-dashoffset', String(1 - progress));

    edges.heroFill.set(
      heroCross.current == null
        ? 0
        : clamp01((best.len - heroCross.current) / HERO_EDGE_RUN),
    );

    const run = (edges.footerRef.current?.offsetHeight ?? 0) - height * 0.5;
    const endY = last.y * scale;
    edges.footerFill.set(
      run > 24 ? clamp01((targetLocal - endY) / run) : targetLocal >= endY ? 1 : 0,
    );
  }, [dotX, dotY, fills, edges, isDesktop]);

  useEffect(() => {
    const c = containerRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      measure();
      update();
    });
    ro.observe(c);
    if (edges.heroEdgeRef.current) ro.observe(edges.heroEdgeRef.current);
    if (edges.startRef.current) ro.observe(edges.startRef.current);
    requestAnimationFrame(() => {
      measure();
      update();
    });
    return () => ro.disconnect();
  }, [measure, update, edges, isDesktop]);

  useScrollTick(containerRef, (top, height, scrollTop) => {
    const resized = height !== viewport.current.height || top !== viewport.current.top;
    viewport.current = { top, height, scrollTop };
    if (resized) {
      measure();
      update();
    } else {
      update();
    }
  });

  const setCardEl = useCallback(
    (i: number) => (el: HTMLDivElement | null) => {
      cardEls.current[i] = el;
    },
    [],
  );

  return (
    <div
      ref={containerRef}
      className="relative mx-auto w-full max-w-[1920px] md:[aspect-ratio:1939.2/4052]"
    >
      {isDesktop ? (
        <div className="absolute inset-0">
          {/* Cobalt Milford spine + lead-in */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            viewBox={`0 0 ${ARTBOARD_W} ${ARTBOARD_H}`}
            fill="none"
            aria-hidden="true"
          >
            <path
              ref={pathRef}
              d={pathD}
              stroke="#2F48D8"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-cobalt"
            style={{
              left: `${(WAYPOINTS.finish.x / ARTBOARD_W) * 100}%`,
              top: `${(WAYPOINTS.finish.y / ARTBOARD_H) * 100}%`,
            }}
          />

          {TRAIL_CARDS.map((card, i) => (
            <div
              key={card.id}
              ref={setCardEl(i)}
              // First card sits over the spine + marker so nothing from the trail paints
              // across its face; the card's own lime border stroke is the only green there.
              className={
                card.id === 'measurement-setup' ? 'absolute z-[35]' : 'absolute z-10'
              }
              style={{
                left: `${(card.left / ARTBOARD_W) * 100}%`,
                top: `${(card.top / ARTBOARD_H) * 100}%`,
                width: `${(card.width / ARTBOARD_W) * 100}%`,
                height: `${(card.height / ARTBOARD_H) * 100}%`,
              }}
            >
              <TrailCard card={card} fill={fills[i]} />
            </div>
          ))}

          {/* Lime progress along the spine */}
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
            viewBox={`0 0 ${ARTBOARD_W} ${ARTBOARD_H}`}
            fill="none"
            aria-hidden="true"
          >
            {len > 0 && (
              <path
                ref={limeRef}
                d={pathD}
                stroke="#D7F25A"
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1}
              />
            )}
          </svg>

          {len > 0 && (
            <motion.div
              aria-hidden="true"
              style={{ x: dotX, y: dotY }}
              className="pointer-events-none absolute left-0 top-0 z-30"
            >
              {!reduceMotion && (
                <motion.div
                  className="absolute rounded-full bg-lime"
                  style={{
                    width: markerSize,
                    height: markerSize,
                    left: -markerSize / 2,
                    top: -markerSize / 2,
                  }}
                  initial={{ scale: 1, opacity: 0.55 }}
                  animate={{ scale: 2.4, opacity: 0 }}
                  transition={{
                    duration: 1.8,
                    ease: [0.23, 1, 0.32, 1],
                    repeat: Infinity,
                    repeatDelay: 0.4,
                  }}
                />
              )}
              <div
                className="relative rounded-full border-white bg-lime"
                style={{
                  width: markerSize,
                  height: markerSize,
                  marginLeft: -markerSize / 2,
                  marginTop: -markerSize / 2,
                  borderWidth: markerBorder,
                }}
              />
            </motion.div>
          )}
        </div>
      ) : (
        <div className="relative z-10 flex flex-col gap-8 px-4 pb-16 pt-8">
          {TRAIL_CARDS.map((card, i) => (
            <div key={card.id} ref={setCardEl(i)} className="w-full">
              <TrailCard card={card} fill={fills[i]} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
