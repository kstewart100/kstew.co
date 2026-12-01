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
import {
  photoCenter,
  trailPhotoById,
  TRAIL_TRIP_MARKERS,
  TRIP_CARD_CLASS,
} from './trips';
import { TripIcons } from './TripIcon';
import { useScrollTick } from './useScrollTick';

/** Path distance past the hero edge while that edge blooms cobalt. */
const HERO_EDGE_RUN = 280;

/** Hiked spine stroke (20% wider than the former 5px before/after pair). */
const HIKE_STROKE = 6;

/** Fallback hero-edge origin X (artboard) before the path is measured. */
const HERO_ORIGIN_FALLBACK_X = 720.5;

/** Fallback marker size until the Get out. period is measured (matches prior h-7). */
const MARKER_SIZE_FALLBACK = 28;

/** Path travel (in marker diameters) before the tip leaves the start square. */
const START_LEAVE_DIAMETERS = 0.6;

/** Footer EdgeStroke height (`h-1`); tip parks on its vertical midline. */
const FOOTER_EDGE_H = 4;

/**
 * TEMP — live path readout in the sticky pill for placing trip stories.
 * Scroll to the spot, read/copy the number, paste in chat.
 * Set to `false` (or remove) when placement is done.
 */
const DEBUG_PATH_STATIONS = false;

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

type Sample = { len: number; x: number; y: number; key: number; maxY: number };
type Pt = { x: number; y: number };
/** Closest path sample to a trip photo’s center. */
type TripAnchor = { x: number; y: number; len: number };
/** TEMP live tip readout for story placement. */
type DebugPathReadout = {
  /** Precise path index 0–1000 (0 = start, 1000 = finish). */
  n: number;
  artboardX: number;
  artboardY: number;
};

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
 * cobalt hike draws behind it (no untraveled “before” spine). Cards start cobalt and fill
 * paper from the farthest-down Y the marker has reached along the path (so uphill snakes
 * do not flutter the fill back up).
 */
export function Trail({ edges }: { edges: Edges }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const samples = useRef<Sample[]>([]);
  const pathLen = useRef(0);
  const heroCross = useRef<number | null>(null);
  const tripAnchors = useRef<TripAnchor[]>([]);
  const scaleRef = useRef(1);
  const viewport = useRef({ top: 0, height: 900, scrollTop: 0 });
  const [len, setLen] = useState(0);
  const [pathD, setPathD] = useState(TRAIL_PATH_D);
  /** Match the movable marker to the stationary Get out. period (px). */
  const [markerSize, setMarkerSize] = useState(MARKER_SIZE_FALLBACK);
  /** After leaving the start square: paper center + cobalt stroke (card-hit look). */
  const [departed, setDeparted] = useState(false);
  /** Which trip dots the hike has reached (scroll-synced; retracts on scroll up). */
  const [tripReached, setTripReached] = useState<boolean[]>(() =>
    TRAIL_TRIP_MARKERS.map(() => false),
  );
  /** TEMP live tip readout for story placement. */
  const [debugReadout, setDebugReadout] = useState<DebugPathReadout | null>(null);
  const [debugCopied, setDebugCopied] = useState(false);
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
      setMarkerSize((prev) => (prev === size ? prev : size));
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
      tripAnchors.current = [];
      heroCross.current = null;
      setTripReached(TRAIL_TRIP_MARKERS.map(() => false));
      setDebugReadout(null);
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
        pts.push({ len: dist, x: p.x, y: p.y, key: 0, maxY: p.y });
      } else {
        const prev = pts[pts.length - 1];
        pts.push({
          len: dist,
          x: p.x,
          y: p.y,
          key: advanceSeekKey(prev.key, p.y - prev.y, dist - prev.len),
          maxY: Math.max(prev.maxY, p.y),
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
        maxY: prev ? Math.max(prev.maxY, end.y) : end.y,
      });
    }
    samples.current = pts;

    // Anchor each trip marker to the path point closest to its linked photo center.
    // Sandfly is the finish — pin to the exact path end so it matches the tip.
    const pathEnd = pts[pts.length - 1];
    tripAnchors.current = TRAIL_TRIP_MARKERS.map((marker) => {
      if (marker.id === 'sandfly' && pathEnd) {
        return { x: pathEnd.x, y: pathEnd.y, len: pathEnd.len };
      }
      const photo = trailPhotoById(marker.photo);
      if (!photo || !pts.length) return { x: 0, y: 0, len: 0 };
      const { x: px, y: py } = photoCenter(photo);
      let best = pts[0];
      let bestD = Infinity;
      for (const s of pts) {
        const d = (s.x - px) ** 2 + (s.y - py) ** 2;
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      return { x: best.x, y: best.y, len: best.len };
    });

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
          maxY: Math.max(pts[i - 1].maxY, edgeYArtboard),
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
      setDeparted((prev) => (prev ? false : prev));
      setTripReached((prev) => (prev.some(Boolean) ? TRAIL_TRIP_MARKERS.map(() => false) : prev));
      const startEl = edges.startRef.current;
      if (startEl) startEl.dataset.departed = 'false';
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
        const y = a.y + clamped * (b.y - a.y);
        best = {
          len: a.len + clamped * (b.len - a.len),
          x: a.x + clamped * (b.x - a.x),
          y,
          key: targetKey,
          // Farthest-down Y along the path so far (a.maxY covers [0..a]; include this segment).
          maxY: Math.max(a.maxY, y),
        };
        break;
      }
      best = pts[i];
    }

    if (targetKey <= first.key) best = first;
    if (targetKey >= last.key) best = last;

    const total = pathLen.current;
    const progress = total > 0 ? best.len / total : 0;

    // Position the marker from the SVG CTM so it shares the hike tip's screen transform.
    const path = pathRef.current;
    let localX = best.x * scale;
    let localY = best.y * scale;
    if (path) {
      const tip = path.getPointAtLength(Math.min(best.len, total));
      const svg = path.ownerSVGElement;
      const ctm = path.getScreenCTM();
      if (svg && ctm) {
        const pt = svg.createSVGPoint();
        pt.x = tip.x;
        pt.y = tip.y;
        const sp = pt.matrixTransform(ctm);
        localX = sp.x - crNow.left;
        localY = sp.y - crNow.top;
      }
      // Cobalt hike = traveled portion only (no untraveled spine underneath).
      path.setAttribute('stroke-dashoffset', String(1 - progress));
    }

    // Park the tip halfway into the footer top edge stroke once the path meets it.
    const footerEl = edges.footerRef.current;
    if (footerEl) {
      const embedY = footerEl.getBoundingClientRect().top + FOOTER_EDGE_H / 2 - crNow.top;
      if (localY >= embedY || best.len >= total) {
        localY = embedY;
        if (path) {
          const svg = path.ownerSVGElement;
          const ctm = path.getScreenCTM();
          if (svg && ctm) {
            const pt = svg.createSVGPoint();
            pt.x = last.x;
            pt.y = last.y;
            const sp = pt.matrixTransform(ctm);
            localX = sp.x - crNow.left;
          } else {
            localX = last.x * scale;
          }
        } else {
          localX = last.x * scale;
        }
      }
    }

    dotX.set(localX);
    dotY.set(localY);

    // Leave the start square → paper centers (start + tip) like cards after the tip hits them.
    const leaveLen = markerSize > 0 ? (markerSize * START_LEAVE_DIAMETERS) / scale : 0;
    const nextDeparted = best.len > leaveLen;
    setDeparted((prev) => (prev === nextDeparted ? prev : nextDeparted));
    const startEl = edges.startRef.current;
    if (startEl) {
      startEl.dataset.departed = nextDeparted ? 'true' : 'false';
    }

    // Indiana Jones dots: appear once the hike reaches each anchor; hide when it retracts.
    const anchors = tripAnchors.current;
    if (anchors.length === TRAIL_TRIP_MARKERS.length) {
      const nextReached = anchors.map((a) => best.len >= a.len);
      setTripReached((prev) =>
        prev.length === nextReached.length && prev.every((v, i) => v === nextReached[i])
          ? prev
          : nextReached,
      );
    }

    // Fill from the farthest-down path Y so far (not the tip's raw Y). Uphill snakes
    // hold the fill line; it only advances as the point reaches new lows on the path.
    const fillScreenY = crNow.top + best.maxY * scale;
    TRAIL_CARDS.forEach((_, i) => {
      const el = cardEls.current[i];
      if (!el) return;
      const r = el.getBoundingClientRect();
      fills[i].set(cardFillProgress(fillScreenY, r.top, r.bottom));
    });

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

    if (DEBUG_PATH_STATIONS) {
      // Tip artboard coords (after footer embed clamp, still report path tip for placement).
      const tipX = best.x;
      const tipY = best.y;
      const n = Math.round(progress * 1000);
      setDebugReadout((prev) => {
        if (
          prev &&
          prev.n === n &&
          prev.artboardX === Math.round(tipX) &&
          prev.artboardY === Math.round(tipY)
        ) {
          return prev;
        }
        return {
          n,
          artboardX: Math.round(tipX),
          artboardY: Math.round(tipY),
        };
      });
    }
  }, [dotX, dotY, fills, edges, isDesktop, markerSize]);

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

  const copyDebugReadout = useCallback(() => {
    if (!debugReadout) return;
    const text = JSON.stringify(debugReadout);
    void navigator.clipboard.writeText(text).then(() => {
      setDebugCopied(true);
      window.setTimeout(() => setDebugCopied(false), 1500);
    });
    // eslint-disable-next-line no-console
    console.log('path point', debugReadout);
  }, [debugReadout]);

  return (
    <div
      ref={containerRef}
      className="relative mx-auto w-full max-w-[1920px] md:[aspect-ratio:1939.2/4052]"
    >
      {DEBUG_PATH_STATIONS && isDesktop && (
        <button
          type="button"
          onClick={copyDebugReadout}
          className="sticky top-[4.75rem] z-50 mx-auto mb-2 flex w-fit items-center gap-2 rounded-full bg-ink px-4 py-2 font-mono text-[12px] leading-none text-paper shadow-[0px_4px_8px_rgba(19,27,61,0.16)] hover:bg-ink/90"
          title="Click to copy current path point"
        >
          <span>DEBUG</span>
          <span className="tabular-nums text-[14px] font-bold text-paper">
            {debugReadout ? debugReadout.n : '—'}
          </span>
          {debugReadout && (
            <span className="opacity-70">
              · {debugReadout.artboardX},{debugReadout.artboardY}
            </span>
          )}
          <span className="opacity-50">{debugCopied ? 'copied' : 'click to copy'}</span>
        </button>
      )}
      {isDesktop ? (
        <div className="absolute inset-0">
          {/* Cobalt hike (measure + draw); untraveled spine is omitted */}
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
            viewBox={`0 0 ${ARTBOARD_W} ${ARTBOARD_H}`}
            fill="none"
            aria-hidden="true"
          >
            <path
              ref={pathRef}
              d={pathD}
              stroke="#2F48D8"
              strokeWidth={HIKE_STROKE}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1}
            />
          </svg>

          {TRAIL_CARDS.map((card, i) => (
            <div
              key={card.id}
              ref={setCardEl(i)}
              // First card sits over the spine + marker so nothing from the trail paints
              // across its face; the card's own cobalt border stroke is the only path there.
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

          {/* Trip easter eggs — dots stay on the path once the hike passes them. */}
          {len > 0 &&
            TRAIL_TRIP_MARKERS.map((marker, i) => {
              const anchor = tripAnchors.current[i];
              if (!anchor) return null;
              const show = tripReached[i];
              const labelOnLeft = marker.side === 'left';
              const showDot = marker.dot !== false;
              // Finish marker rides the tip (incl. footer park) so end + Sandfly coincide.
              const atFinish = marker.id === 'sandfly';
              // Clear the tip disk + hike stroke so copy never sits on the path.
              const labelGap = markerSize / 2 + HIKE_STROKE + 10;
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
                          top: `${(anchor.y / ARTBOARD_H) * 100}%`,
                        }
                  }
                >
                  <motion.div
                    className="relative flex items-center justify-center"
                    initial={false}
                    animate={
                      show ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.65 }
                    }
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
                    }
                    style={{
                      pointerEvents: 'none',
                      width: markerSize,
                      height: markerSize,
                      ...(atFinish
                        ? {
                            marginLeft: -markerSize / 2,
                            marginTop: -markerSize / 2,
                          }
                        : null),
                    }}
                  >
                    {showDot ? (
                      <span className="block size-full shrink-0 rounded-full bg-cobalt" />
                    ) : null}
                    <span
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
                    </span>
                  </motion.div>
                </motion.div>
              );
            })}

          {len > 0 && (
            <motion.div
              aria-hidden="true"
              style={{ x: dotX, y: dotY }}
              className="pointer-events-none absolute left-0 top-0 z-30"
            >
              {!reduceMotion && (
                <motion.div
                  className={`absolute bg-cobalt ${departed ? 'rounded-full' : ''}`}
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
                className={
                  departed
                    ? 'relative box-border rounded-full border-cobalt bg-paper'
                    : 'relative bg-cobalt'
                }
                style={{
                  width: markerSize,
                  height: markerSize,
                  marginLeft: -markerSize / 2,
                  marginTop: -markerSize / 2,
                  borderWidth: departed
                    ? Math.max(2, Math.round(markerSize * 0.18))
                    : 0,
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
