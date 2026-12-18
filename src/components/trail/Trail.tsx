import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  motion,
  motionValue,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
} from 'framer-motion';

import { cardFillProgress, TRAIL_CARDS, WAYPOINTS } from './cards';
import { MOBILE_HIKE_XY } from './mobileHikePoints';
import {
  ARTBOARD_W,
  HIKE_FULL_PATH_D,
  LAKE_JOIN,
  LAKE_JOIN_TANGENT,
  LEAD_IN_NORM,
  TRAIL_CROP_H,
  TRAIL_CROP_Y_MIN,
  mergePathD,
} from './pathData';
import { Topo } from './Topo';
import { TrailCard } from './TrailCard';
import { TRAIL_SECTION_CARD_IDS } from './TrailScrollSpy';
import {
  pathVisitNearest,
  photoCenter,
  trailPhotoById,
  TRAIL_TRIP_MARKERS,
  TRIP_CARD_CLASS,
} from './trips';
import { TripIcons } from './TripIcon';
import { useScrollTick } from './useScrollTick';

/** Path distance past the hero edge while that edge blooms cobalt. */
const HERO_EDGE_RUN = 280;

/** Hiked spine stroke — same as /v2/hike. */
const HIKE_STROKE = 6;

/** Fallback tip size until the Get out. period is measured. */
const MARKER_SIZE_FALLBACK = 28;

/**
 * Fade Glade Wharf (and any left-rail trip marker) this many px before its
 * top edge reaches the scrollspy — so the spy doesn’t look like it covers it.
 */
const SPY_CLEARANCE_FADE_PX = 28;

/** Soften a trip marker as it rises into the fixed left scrollspy. */
function applyScrollSpyClearanceFade() {
  const spy = document.querySelector<HTMLElement>('[data-trail-scrollspy]');
  const glade = document.querySelector<HTMLElement>('[data-trip-id="glade"]');
  if (!glade) return;

  const spyVisible =
    !!spy &&
    spy.getAttribute('aria-hidden') !== 'true' &&
    window.matchMedia('(min-width: 1024px)').matches;

  if (!spyVisible || !spy) {
    glade.style.opacity = '';
    glade.style.transition = '';
    return;
  }

  const marker = glade.getBoundingClientRect();
  const placard = glade.querySelector<HTMLElement>('[data-trip-placard]');
  const placardRect = placard?.getBoundingClientRect();
  const left = Math.min(marker.left, placardRect?.left ?? marker.left);
  const right = Math.max(marker.right, placardRect?.right ?? marker.right);
  const top = Math.min(marker.top, placardRect?.top ?? marker.top);
  const spyRect = spy.getBoundingClientRect();

  const horizontallyNear = left < spyRect.right + 8 && right > spyRect.left - 8;
  let fade = 1;
  if (horizontallyNear) {
    const gap = top - spyRect.bottom;
    if (gap <= 0) fade = 0;
    else if (gap < SPY_CLEARANCE_FADE_PX) fade = gap / SPY_CLEARANCE_FADE_PX;
  }

  glade.style.transition = 'opacity 160ms linear';
  glade.style.opacity = fade >= 0.995 ? '' : String(fade);
}

/** Path travel (in marker diameters) before the tip leaves the start square. */
const START_LEAVE_DIAMETERS = 0.6;

/** Fallback hero-edge origin X (artboard) before the path is measured. */
const HERO_ORIGIN_FALLBACK_X = 720.5;

/** Footer edge stroke in artboard units — screen px = this × scaleRef (matches hike / cards). */
const FOOTER_EDGE_ART = 6;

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
  /** Below hero supporting copy — lead-in bend target (clears the letters). */
  bendRef: React.RefObject<HTMLElement | null>;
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
function advanceSeekKey(
  key: number,
  dy: number,
  ds: number,
  snakeWeight = SNAKE_KEY_WEIGHT,
) {
  const down = Math.max(dy, 0);
  return key + down + snakeWeight * Math.max(0, ds - down);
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

/**
 * How much of the original lateral S to keep when no bend anchor is available
 * (1 = full LEAD_IN_NORM S, 0 = straight period→lake line).
 */
const LEAD_IN_S_AMOUNT = 0.55;

/** Fit the lead-in from the Get out. period to the lake join (fallback S). */
function fitLeadIn(from: Pt, to: Pt): Pt[] {
  return LEAD_IN_NORM.map(({ t, u }) => {
    // Straight-line u would be 1−t; pull the S toward that.
    const uSoft = 1 - t + LEAD_IN_S_AMOUNT * (u - (1 - t));
    return {
      x: to.x + (from.x - to.x) * uSoft,
      y: from.y + (to.y - from.y) * t,
    };
  });
}

/**
 * Quadratic through `via` (under hero supporting copy): solve for the control
 * point so Q(tv) = via, then sample for the lake-tangent blend.
 */
function fitLeadInVia(from: Pt, via: Pt, to: Pt): Pt[] {
  const ySpan = to.y - from.y || 1;
  const tv = clamp01((via.y - from.y) / ySpan);
  const t = Math.min(0.92, Math.max(0.08, tv));
  const a = (1 - t) ** 2;
  const b = 2 * (1 - t) * t;
  const c = t ** 2;
  const ctrl = {
    x: (via.x - a * from.x - c * to.x) / b,
    y: (via.y - a * from.y - c * to.y) / b,
  };
  const pts: Pt[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const u = 1 - s;
    pts.push({
      x: u * u * from.x + 2 * u * s * ctrl.x + s * s * to.x,
      y: u * u * from.y + 2 * u * s * ctrl.y + s * s * to.y,
    });
  }
  return pts;
}

/**
 * Pull the last stretch of the lead-in onto the boat departure line so the
 * S-curve and GPS track meet as one continuous stroke (no corner at the join).
 */
function alignLeadInToLake(pts: Pt[]): Pt[] {
  const next = LAKE_JOIN_TANGENT[0];
  const dx = next.x - LAKE_JOIN.x;
  const dy = next.y - LAKE_JOIN.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const out = pts.map((p) => ({ ...p }));
  const blendFrom = Math.max(0, out.length - 6);
  for (let i = blendFrom; i < out.length - 1; i++) {
    const t = (i - blendFrom) / (out.length - 1 - blendFrom || 1);
    const back = (out.length - 1 - i) * (len * 0.85);
    const onLine = {
      x: LAKE_JOIN.x - ux * back,
      y: LAKE_JOIN.y - uy * back,
    };
    out[i] = {
      x: out[i].x * (1 - t) + onLine.x * t,
      y: out[i].y * (1 - t) + onLine.y * t,
    };
  }
  out[out.length - 1] = { x: LAKE_JOIN.x, y: LAKE_JOIN.y };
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

function leadInPath(from: Pt, via?: Pt | null): string {
  const pts = via
    ? fitLeadInVia(from, via, LAKE_JOIN)
    : fitLeadIn(from, LAKE_JOIN);
  return catmullToPath(alignLeadInToLake(pts), LAKE_JOIN_TANGENT);
}

/** Sample a cubic Bézier into polyline points. */
function sampleCubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps = 28): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return pts;
}

/** Polyline `d` covering samples from the start through `drawLen` (inclusive). */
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
 * Off-DOM path for getTotalLength / getPointAtLength — never mutate the visible spine
 * (stamping HIKE_FULL_PATH_D on pathRef paints the whole trail ahead of the tip on iOS).
 */
function withProbePath<T>(d: string, fn: (path: SVGPathElement) => T): T {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText =
    'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  svg.appendChild(path);
  document.body.appendChild(svg);
  try {
    return fn(path);
  } finally {
    svg.remove();
  }
}

let mobileHikeRawCache: Pt[] | null = null;

/** GPS points from the lake join → Sandfly in artboard space (pre-sampled at build time). */
function mobileHikeRaw(): Pt[] {
  if (mobileHikeRawCache) return mobileHikeRawCache;
  const raw: Pt[] = [];
  for (let i = 0; i + 1 < MOBILE_HIKE_XY.length; i += 2) {
    raw.push({ x: MOBILE_HIKE_XY[i], y: MOBILE_HIKE_XY[i + 1] });
  }
  mobileHikeRawCache = raw;
  return raw;
}

/**
 * Mobile spine: desktop GPS from the lake join → Sandfly, fitted into the
 * period→footer column. Intro drops from the period and swerves into the first card.
 */
function buildMobileTrailPath(
  from: Pt,
  to: Pt,
  width: number,
  firstCardTop: number | null,
  bendY: number | null,
): { d: string; pts: Pt[] } {
  const raw = mobileHikeRaw();
  if (!raw.length) return { d: '', pts: [] };

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of raw) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const srcW = Math.max(maxX - minX, 1);
  const srcH = Math.max(maxY - minY, 1);

  // Fit into a padded column with slack so we can nudge toward the period
  // without ever pushing a meander past the side edges.
  const padX = Math.max(width * 0.12, 40);
  const left = padX;
  const right = width - padX;
  const destW = Math.max(right - left, 40);
  const destH = Math.max(to.y - from.y, 80);
  const drawnW = destW * 0.82;
  const sx = drawnW / srcW;
  const sy = destH / srcH;
  const ox = left + (destW - drawnW) / 2;
  const clampX = (x: number) => Math.min(right, Math.max(left, x));

  // Keep the GPS in the padded column — do NOT slide it under the period.
  // The intro cubic reaches from the period into the hike at the first card.
  const hike = raw.map((p) => ({
    x: clampX(ox + (p.x - minX) * sx),
    y: from.y + (p.y - minY) * sy,
  }));

  // Join the GPS spine inside the first card so the swerve has room to descend.
  const cardY =
    firstCardTop != null && firstCardTop > from.y + 24
      ? firstCardTop + 96
      : from.y + Math.max((to.y - from.y) * 0.1, 120);
  let joinIdx = 0;
  for (let i = 0; i < hike.length; i++) {
    joinIdx = i;
    if (hike[i].y >= cardY) break;
  }
  const join = hike[joinIdx];
  const lateral = join.x - from.x;
  // Hold near the period X through the hero; start the bend at the paper edge so the
  // swerve reads in the gap and down into the card (not as a flat hook on the top edge).
  const paperTop = -28;
  const bendAt = Math.min(
    join.y - 72,
    Math.max(paperTop, bendY != null ? Math.max(bendY, paperTop) : paperTop),
  );
  const bendPt = {
    x: clampX(from.x + lateral * 0.04),
    y: bendAt,
  };
  // 1) Drop from the period — mostly vertical until just above the paper gap.
  const drop = sampleCubic(
    from,
    { x: clampX(from.x), y: from.y + (bendAt - from.y) * 0.45 },
    { x: clampX(from.x + lateral * 0.02), y: bendAt - 8 },
    bendPt,
    24,
  );
  // 2) Keep dropping, then swerve late so the bend reads as it hits the card.
  const hook = Math.min(Math.max(Math.abs(lateral) * 0.28, 28), 56);
  const swerve = sampleCubic(
    bendPt,
    {
      x: clampX(bendPt.x + lateral * 0.06),
      y: bendAt + (join.y - bendAt) * 0.55,
    },
    {
      x: clampX(join.x - Math.sign(lateral || -1) * hook * 0.35),
      y: join.y - (join.y - bendAt) * 0.06,
    },
    join,
    28,
  );
  const lead = [...drop, ...swerve.slice(1)];

  const mapped: Pt[] = [...lead];
  for (let i = joinIdx + 1; i < hike.length; i++) {
    mapped.push(hike[i]);
  }

  // Tiny footer park if the scaled finish isn’t already on the edge stroke.
  const last = mapped[mapped.length - 1];
  if (last && Math.abs(last.y - to.y) > 1) {
    mapped.push({ x: clampX(last.x), y: to.y });
  }

  // Polyline keeps the GPS kinks after the lead-in.
  const parts = [`M${mapped[0].x.toFixed(2)} ${mapped[0].y.toFixed(2)}`];
  for (let i = 1; i < mapped.length; i++) {
    parts.push(`L${mapped[i].x.toFixed(2)} ${mapped[i].y.toFixed(2)}`);
  }
  return { d: parts.join(''), pts: mapped };
}

/**
 * Even-spaced points along a polyline (same result as getPointAtLength on its `d`),
 * in one forward walk instead of thousands of DOM length queries.
 */
function resamplePolyline(
  pts: Pt[],
  stepFor: (total: number) => number,
): { total: number; samples: { len: number; x: number; y: number }[] } {
  if (pts.length < 2) return { total: 0, samples: [] };
  const lens = [0];
  for (let i = 1; i < pts.length; i++) {
    lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const total = lens[lens.length - 1];
  if (!(total > 0)) return { total: 0, samples: [] };
  const step = stepFor(total);
  const samples: { len: number; x: number; y: number }[] = [];
  let seg = 1;
  const at = (dist: number) => {
    while (seg < lens.length - 1 && lens[seg] < dist) seg++;
    const a = pts[seg - 1];
    const b = pts[seg];
    const t = clamp01((dist - lens[seg - 1]) / (lens[seg] - lens[seg - 1] || 1));
    return { len: dist, x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  };
  for (let dist = 0; dist <= total; dist += step) samples.push(at(dist));
  if (samples[samples.length - 1].len < total) samples.push(at(total));
  return { total, samples };
}

/** GPS spine from the lake join through Sandfly (sampled from HIKE_FULL_PATH_D). */
function hikeTailFromLake(): string {
  return withProbePath(HIKE_FULL_PATH_D, (pathEl) => {
  const total = pathEl.getTotalLength();
  const probe = Math.max(total / 2000, 1);
  let bestLen = 0;
  let bestD = Infinity;
  for (let dist = 0; dist <= total; dist += probe) {
    const p = pathEl.getPointAtLength(dist);
    const d = (p.x - LAKE_JOIN.x) ** 2 + (p.y - LAKE_JOIN.y) ** 2;
    if (d < bestD) {
      bestD = d;
      bestLen = dist;
    }
  }
  const start = pathEl.getPointAtLength(bestLen);
  const parts = [`M${start.x.toFixed(2)} ${start.y.toFixed(2)}`];
  const fine = Math.max(total / 1500, 2);
  for (let dist = bestLen + fine; dist < total; dist += fine) {
    const p = pathEl.getPointAtLength(dist);
    parts.push(`L${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
  }
  const end = pathEl.getPointAtLength(total);
  parts.push(`L${end.x.toFixed(2)} ${end.y.toFixed(2)}`);
  return parts.join('');
  });
}

/**
 * Period tip + S-curve into the lake GPS join, then the hike spine to Sandfly.
 * Cobalt hike draws on scroll; cards fill from farthest-down path Y.
 */
export function Trail({ edges }: { edges: Edges }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  /** Tip wrapper — positioned imperatively with the stroke so they stay locked. */
  const tipRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const samples = useRef<Sample[]>([]);
  const pathLen = useRef(0);
  const heroCross = useRef<number | null>(null);
  const tripAnchors = useRef<TripAnchor[]>([]);
  const hikeTailRef = useRef<string | null>(null);
  const scaleRef = useRef(1);
  /** Subtracted from path Y when converting to container-local px (artboard crop on desktop). */
  const pathY0Ref = useRef(TRAIL_CROP_Y_MIN);
  const viewport = useRef({ top: 0, height: 900, scrollTop: 0, maxScroll: 0 });
  const [len, setLen] = useState(0);
  /** Empty until measure — never paint HIKE_FULL_PATH_D undashed on the live spine. */
  const [pathD, setPathD] = useState('');
  /** Full spine `d` — visible path is truncated to draw progress (Safari ignores dash paint). */
  const fullPathDRef = useRef('');
  /** Match the movable marker to the stationary Get out. period (px). */
  const [markerSize, setMarkerSize] = useState(MARKER_SIZE_FALLBACK);
  /** After leaving the start square: paper center + cobalt stroke (card-hit look). */
  const [departed, setDeparted] = useState(false);
  /** Which trip dots the hike has reached (scroll-synced; retracts on scroll up). */
  const [tripReached, setTripReached] = useState<boolean[]>(() =>
    TRAIL_TRIP_MARKERS.map(() => false),
  );
  /** Only the latest reached placard is shown; prior ones fade out. */
  const activeTripIndex = useMemo(() => {
    let last = -1;
    for (let i = 0; i < tripReached.length; i++) {
      if (tripReached[i]) last = i;
    }
    return last;
  }, [tripReached]);
  /** TEMP live tip readout for story placement. */
  const [debugReadout, setDebugReadout] = useState<DebugPathReadout | null>(null);
  const [debugCopied, setDebugCopied] = useState(false);
  const isDesktop = useIsDesktop();

  const dotX = useMotionValue(0);
  const dotY = useMotionValue(0);
  /** Drawn hike fraction — reapplied after React commits so stroke can't lag the tip. */
  const drawProgressRef = useRef(0);
  const fills = useMemo(() => TRAIL_CARDS.map(() => motionValue(0)), []);
  const reduceMotion = useReducedMotion();

  const applyDrawProgress = useCallback((progress: number) => {
    drawProgressRef.current = clamp01(progress);
    const path = pathRef.current;
    if (!path) return;
    // Safari ignores stroke-dash paint for this spine — truncate `d` so undrawn
    // geometry is not in the DOM.
    const total = pathLen.current || 0;
    const p = drawProgressRef.current;
    const full = fullPathDRef.current;
    path.style.removeProperty('stroke-dasharray');
    path.style.removeProperty('stroke-dashoffset');
    path.removeAttribute('stroke-dasharray');
    path.removeAttribute('stroke-dashoffset');
    path.removeAttribute('pathLength');

    if (!(total > 0) || !full || p <= 0 || samples.current.length === 0) {
      path.style.opacity = '0';
      path.removeAttribute('d');
      return;
    }

    const drawLen = p * total;
    const trunc = truncateSamplesToLen(samples.current, drawLen);
    if (!trunc) {
      path.style.opacity = '0';
      path.removeAttribute('d');
      return;
    }
    path.setAttribute('d', trunc);
    path.style.opacity = '';
  }, []);

  // Re-apply truncated `d` after every commit so React can't restamp a full spine.
  useLayoutEffect(() => {
    applyDrawProgress(drawProgressRef.current);
  });

  const measure = useCallback(() => {
    const c = containerRef.current;
    const path = pathRef.current;
    if (!c) return;

    const cr = c.getBoundingClientRect();
    const width = cr.width;
    const startEl = edges.startRef.current;

    // —— Mobile: page-pixel spine from the period to the footer ——
    if (!isDesktop) {
      scaleRef.current = 1;
      pathY0Ref.current = 0;
      tripAnchors.current = [];
      setTripReached(TRAIL_TRIP_MARKERS.map(() => false));
      setDebugReadout(null);

      if (!startEl || !path) {
        pathLen.current = 0;
        setLen(0);
        setPathD('');
        fullPathDRef.current = '';
        samples.current = [];
        heroCross.current = null;
        applyDrawProgress(0);
        return;
      }

      const s = startEl.getBoundingClientRect();
      const size = Math.round(Math.max(s.width, s.height));
      setMarkerSize((prev) => (prev === size ? prev : size));
      const from = {
        x: s.left + s.width / 2 - cr.left,
        y: s.top + s.height / 2 - cr.top,
      };
      const footerEl = edges.footerRef.current;
      const footerRect = footerEl?.getBoundingClientRect();
      const to = {
        x: width * 0.5,
        y: footerRect
          ? footerRect.top + (FOOTER_EDGE_ART * scaleRef.current) / 2 - cr.top
          : cr.height + 48,
      };

      const firstCard = cardEls.current[0];
      const firstCardTop = firstCard
        ? firstCard.getBoundingClientRect().top - cr.top
        : null;
      const bendEl = edges.bendRef.current;
      const bendY = bendEl
        ? bendEl.getBoundingClientRect().bottom - cr.top + 12
        : null;
      // Spine is a polyline we already hold in memory — sample it in JS, never via the DOM
      // (stamping the full `d` on the visible path paints the whole trail on iOS).
      const spine = buildMobileTrailPath(from, to, width, firstCardTop, bendY);
      const d = spine.d;
      setPathD(d);
      fullPathDRef.current = d;
      const { total, samples: even } = resamplePolyline(spine.pts, (t) =>
        Math.max(t / 1400, 1.5),
      );
      pathLen.current = total;
      setLen(total);

      // Lighter snake weight than desktop — keeps tip nearer mid while still
      // crediting sideways arc so reveal doesn't dump fold chunks.
      const mobileSnake = 0.28;
      const pts: Sample[] = [];
      for (const p of even) {
        const prev = pts[pts.length - 1];
        pts.push(
          prev
            ? {
                ...p,
                key: advanceSeekKey(prev.key, p.y - prev.y, p.len - prev.len, mobileSnake),
                maxY: Math.max(prev.maxY, p.y),
              }
            : { ...p, key: 0, maxY: p.y },
        );
      }
      samples.current = pts;
      applyDrawProgress(drawProgressRef.current);

      const edgeEl = edges.heroEdgeRef.current;
      const edgeY = edgeEl
        ? edgeEl.getBoundingClientRect().top + edgeEl.offsetHeight / 2 - cr.top
        : 0;
      let cross: Sample | null = null;
      for (let i = 1; i < pts.length; i++) {
        if (pts[i - 1].y < edgeY && pts[i].y >= edgeY) {
          const t = (edgeY - pts[i - 1].y) / (pts[i].y - pts[i - 1].y || 1);
          cross = {
            len: pts[i - 1].len + t * (pts[i].len - pts[i - 1].len),
            x: pts[i - 1].x + t * (pts[i].x - pts[i - 1].x),
            y: edgeY,
            key: pts[i - 1].key + t * (pts[i].key - pts[i - 1].key),
            maxY: Math.max(pts[i - 1].maxY, edgeY),
          };
          break;
        }
      }
      heroCross.current = cross ? cross.len : null;

      const page = c.parentElement?.getBoundingClientRect() ?? cr;
      const finish = pts[pts.length - 1];
      edges.heroOrigin.set(
        (cr.left - page.left + (cross ? cross.x : from.x)) / page.width,
      );
      edges.footerOrigin.set(
        (cr.left - page.left + (finish?.x ?? to.x)) / page.width,
      );
      return;
    }

    // —— Desktop: period → bend → lake join, then GPS to Sandfly ——
    const scale = width / ARTBOARD_W;
    scaleRef.current = scale;
    pathY0Ref.current = TRAIL_CROP_Y_MIN;

    let d = HIKE_FULL_PATH_D;
    if (startEl && path) {
      const s = startEl.getBoundingClientRect();
      const size = Math.round(Math.max(s.width, s.height));
      setMarkerSize((prev) => (prev === size ? prev : size));
      const from = {
        x: (s.left + s.width / 2 - cr.left) / scale,
        y: TRAIL_CROP_Y_MIN + (s.top + s.height / 2 - cr.top) / scale,
      };
      const bendEl = edges.bendRef.current;
      let via: Pt | null = null;
      if (bendEl) {
        const b = bendEl.getBoundingClientRect();
        via = {
          x: (b.left + b.width / 2 - cr.left) / scale,
          y: TRAIL_CROP_Y_MIN + (b.top + b.height / 2 - cr.top) / scale,
        };
      }
      if (!hikeTailRef.current) {
        hikeTailRef.current = hikeTailFromLake();
      }
      d = mergePathD(leadInPath(from, via), hikeTailRef.current);
    }
    setPathD(d);
    fullPathDRef.current = d;

    if (!path) {
      pathLen.current = 0;
      setLen(0);
      samples.current = [];
      tripAnchors.current = [];
      heroCross.current = null;
      edges.heroOrigin.set((HERO_ORIGIN_FALLBACK_X * scale) / Math.max(width, 1));
      edges.footerOrigin.set((WAYPOINTS.finish.x * scale) / Math.max(width, 1));
      return;
    }

    path.setAttribute('d', d);
    const total = d ? path.getTotalLength() : 0;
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
    applyDrawProgress(drawProgressRef.current);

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
      return pathVisitNearest(pts, px, py, marker.pass ?? 1);
    });

    const edgeEl = edges.heroEdgeRef.current;
    const edgeYArtboard = edgeEl
      ? TRAIL_CROP_Y_MIN +
        (edgeEl.getBoundingClientRect().top + edgeEl.offsetHeight / 2 - cr.top) / scale
      : TRAIL_CROP_Y_MIN;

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
  }, [edges, isDesktop, applyDrawProgress]);

  const update = useCallback(() => {
    const c = containerRef.current;
    if (!c) return;

    const { top, height } = viewport.current;
    const mid = top + height * 0.5;

    const pts = samples.current;
    if (!pts.length) {
      // Path not ready yet — fill cards from mid-viewport as a stand-in.
      TRAIL_CARDS.forEach((_, i) => {
        const el = cardEls.current[i];
        if (!el) return;
        const r = el.getBoundingClientRect();
        fills[i].set(cardFillProgress(mid, r.top, r.bottom));
      });
      const cr = c.getBoundingClientRect();
      edges.heroFill.set(clamp01((mid - cr.top) / Math.max(height * 0.35, 1)));
      const footerEl = edges.footerRef.current;
      if (footerEl) {
        const fr = footerEl.getBoundingClientRect();
        edges.footerFill.set(cardFillProgress(mid, fr.top, fr.bottom));
      } else {
        edges.footerFill.set(0);
      }
      setDeparted((prev) => (prev ? false : prev));
      setTripReached((prev) => (prev.some(Boolean) ? TRAIL_TRIP_MARKERS.map(() => false) : prev));
      const startEl = edges.startRef.current;
      if (startEl) startEl.dataset.departed = 'false';
      if (tipRef.current) tipRef.current.style.opacity = '';
      applyScrollSpyClearanceFade();
      return;
    }

    const scale = scaleRef.current;
    const pathY0 = pathY0Ref.current;
    const crNow = c.getBoundingClientRect();
    const { scrollTop, maxScroll } = viewport.current;
    const targetLocal = mid - crNow.top;
    const first = pts[0];
    const last = pts[pts.length - 1];
    // Mid-viewport path Y, and the (constant) mid Y at scrollTop=0.
    const midSeekY = pathY0 + targetLocal / scale;
    const midAtTop = height * 0.5 - (crNow.top - top + scrollTop);
    // Start on the Get out. period; catch up to mid-tracking over the intro scroll gap.
    const firstLocalY = (first.y - pathY0) * scale;
    // When the period sits below viewport mid (common on mobile), midAtTop < firstLocalY
    // and the old introPx clamped to 1 — tip stayed stuck until mid scrolled down to the
    // period. Walk the path with scroll until the period reaches mid, then track mid
    // without retracting past the intro endpoint (mid lags the scroll-walk by ~periodBelowMidPx).
    const periodBelowMidPx = firstLocalY - midAtTop;
    let seekY: number;
    if (periodBelowMidPx > 0) {
      const introPx = Math.max(periodBelowMidPx, 1);
      const scrollSeekY = first.y + scrollTop / scale;
      const introEndY = first.y + introPx / scale;
      seekY =
        scrollTop < introPx
          ? scrollSeekY
          : Math.max(midSeekY, introEndY);
    } else {
      const introPx = Math.max(midAtTop - firstLocalY, 1);
      const introT = clamp01(scrollTop / introPx);
      seekY = first.y + introT * (midSeekY - first.y);
    }

    // Mirror the intro catch-up at the bottom: when the footer is shorter than
    // half the viewport, mid-viewport stops above `last.y` even at max scroll.
    // Smoothly absorb the shortfall over the final stretch so the tip lands on
    // the footer edge (and Sandfly Point / footer latch fire).
    if (maxScroll > 0) {
      const lastLocalY = (last.y - pathY0) * scale;
      const remaining = Math.max(0, maxScroll - scrollTop - 0.5);
      const shortfallPx = lastLocalY - (targetLocal + remaining);
      if (shortfallPx > 0) {
        const outroPx = Math.max(shortfallPx * 2, height * 0.5);
        const u = clamp01(1 - remaining / outroPx);
        const eased = u * u * (3 - 2 * u);
        seekY = u >= 1 ? last.y : seekY + eased * (shortfallPx / scale);
      }
    }

    // Map viewport Y through the monotonic seek key so sideways/uphill snakes
    // consume scroll gradually. Raw Y-crossing jumps across path folds and dumps
    // large spine chunks in one frame (especially once reveal is truncation-based).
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
    // Tip center = geometric path end; pull back half stroke so round-cap paint
    // lands on the tip (linecap otherwise sticks ~3px past the point).
    const drawLen =
      total > 0 ? Math.max(0, Math.min(best.len - HIKE_STROKE / 2, total)) : 0;
    const progress = total > 0 ? drawLen / total : 0;
    applyDrawProgress(progress);

    // Tip from sample coords on mobile (page-pixel spine). Desktop uses CTM on
    // the truncated visible path (end ≈ tip).
    const path = pathRef.current;
    let localX = best.x * scale;
    let localY = (best.y - pathY0) * scale;
    // applyDrawProgress may clear `d` at progress 0 (Safari blank-ahead). Don't
    // call getPointAtLength on an empty path — sample coords stay as fallback.
    if (path && isDesktop && path.getAttribute('d')) {
      const tip = path.getPointAtLength(path.getTotalLength());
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
    }

    // Park the tip halfway into the footer top edge stroke once the path meets it.
    const footerEl = edges.footerRef.current;
    if (footerEl) {
      const footerEdgeH = FOOTER_EDGE_ART * scale;
      const embedY = footerEl.getBoundingClientRect().top + footerEdgeH / 2 - crNow.top;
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

    // Imperative tip transform — same turn as stroke reveal (Framer x/y lagged the path).
    // Mobile: hide tip over card faces so it never paints on card copy.
    if (tipRef.current) {
      tipRef.current.style.transform = `translate3d(${localX}px, ${localY}px, 0)`;
      if (!isDesktop) {
        const tipR = tipRef.current.getBoundingClientRect();
        const tx = tipR.left + tipR.width / 2;
        const ty = tipR.top + tipR.height / 2;
        const tipOverCard = cardEls.current.some((el) => {
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return tx >= r.left && tx <= r.right && ty >= r.top && ty <= r.bottom;
        });
        tipRef.current.style.opacity = tipOverCard ? '0' : '';
      } else if (tipRef.current.style.opacity) {
        tipRef.current.style.opacity = '';
      }
    }
    dotX.set(localX);
    // CTM already accounts for the crop viewBox; fallbacks above do too.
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

    applyScrollSpyClearanceFade();

    // Fill from the farthest-down path Y so far (not the tip's raw Y). Uphill snakes
    // hold the fill line; it only advances as the point reaches new lows on the path.
    const fillScreenY = crNow.top + (best.maxY - pathY0) * scale;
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

    // Same card-fill model: tip’s farthest-down Y (or parked tip) crossing the
    // footer top → awaken + edge stroke, matching TrailCard’s latch.
    const footerElForFill = edges.footerRef.current;
    if (footerElForFill) {
      const fr = footerElForFill.getBoundingClientRect();
      const tipScreenY = crNow.top + localY;
      edges.footerFill.set(
        cardFillProgress(Math.max(fillScreenY, tipScreenY), fr.top, fr.bottom),
      );
    } else {
      edges.footerFill.set(0);
    }

    if (DEBUG_PATH_STATIONS) {
      // Tip artboard coords (after footer embed clamp, still report path tip for placement).
      const tipX = best.x;
      const tipY = best.y;
      const n = Math.round((total > 0 ? best.len / total : 0) * 1000);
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
  }, [applyDrawProgress, dotX, dotY, fills, edges, isDesktop, markerSize]);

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
    if (edges.bendRef.current) ro.observe(edges.bendRef.current);
    if (edges.footerRef.current) ro.observe(edges.footerRef.current);
    requestAnimationFrame(() => {
      measure();
      update();
      // Cards finish layout a frame later on mobile — rebuild the weave then.
      requestAnimationFrame(() => {
        measure();
        update();
      });
    });
    return () => ro.disconnect();
  }, [measure, update, edges, isDesktop]);

  useScrollTick(containerRef, (top, height, scrollTop, maxScroll) => {
    const resized = height !== viewport.current.height || top !== viewport.current.top;
    viewport.current = { top, height, scrollTop, maxScroll };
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
      className="relative mx-auto w-full max-w-[1920px] overflow-visible"
      style={
        isDesktop
          ? ({ aspectRatio: `${ARTBOARD_W} / ${TRAIL_CROP_H}` } as React.CSSProperties)
          : undefined
      }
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
          {/* Figma Frame 85 crop — topo clipped; path/tip may paint into the hero. */}
          <Topo yMin={TRAIL_CROP_Y_MIN} viewH={TRAIL_CROP_H} />
          {/* Period → lake lead-in, then GPS spine; untraveled spine omitted */}
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
            viewBox={`0 ${TRAIL_CROP_Y_MIN} ${ARTBOARD_W} ${TRAIL_CROP_H}`}
            fill="none"
            aria-hidden="true"
          >
            <path
              ref={pathRef}
              stroke="#2F48D8"
              strokeWidth={HIKE_STROKE}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ opacity: pathD ? undefined : 0 }}
            />
          </svg>

          {TRAIL_CARDS.map((card, i) => {
            const sectionId = TRAIL_SECTION_CARD_IDS[card.id];
            return (
              <div
                key={card.id}
                id={sectionId}
                ref={setCardEl(i)}
                // Cards sit over the spine + pulsing tip (z-20 / z-30) so the trail ducks
                // cleanly behind each face instead of painting across copy; the card's own
                // cobalt border stroke matches the spine width. Artboard height is a floor —
                // three-line titles grow the card instead of overlapping the icon/CTA.
                className="absolute z-[35] flex flex-col"
                style={{
                  left: `${(card.left / ARTBOARD_W) * 100}%`,
                  top: `${((card.top - TRAIL_CROP_Y_MIN) / TRAIL_CROP_H) * 100}%`,
                  width: `${(card.width / ARTBOARD_W) * 100}%`,
                  minHeight: `${(card.height / TRAIL_CROP_H) * 100}%`,
                  scrollMarginTop: sectionId ? 88 : undefined,
                }}
              >
                <TrailCard card={card} fill={fills[i]} matchArtboard />
              </div>
            );
          })}

          {/* Trip easter eggs — path dots stick; only the latest placard is visible. */}
          {len > 0 &&
            TRAIL_TRIP_MARKERS.map((marker, i) => {
              const anchor = tripAnchors.current[i];
              if (!anchor) return null;
              const reached = tripReached[i];
              const showPlacard = i === activeTripIndex;
              const labelOnLeft = marker.side === 'left';
              const showDot = marker.dot !== false;
              // Finish marker rides the tip (incl. footer park) so end + Sandfly coincide.
              const atFinish = marker.id === 'sandfly';
              // Clear the tip disk + hike stroke so copy never sits on the path.
              const labelGap = markerSize / 2 + HIKE_STROKE + 10;
              const placardEase = [0.23, 1, 0.32, 1] as const;
              return (
                <motion.div
                  key={marker.id}
                  data-trip-id={marker.id}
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
                          top: `${((anchor.y - TRAIL_CROP_Y_MIN) / TRAIL_CROP_H) * 100}%`,
                        }
                  }
                >
                  <div
                    className="relative flex items-center justify-center"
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
                      data-trip-placard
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
              data-trail-tip=""
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-30 will-change-transform"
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
            </div>
          )}
        </div>
      ) : (
        <div className="relative overflow-visible">
          {/* Soft topo wash — moderate crop; side fade so loops don’t read as running off-screen. */}
          <div
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
            aria-hidden="true"
            style={{
              maskImage:
                'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
            }}
          >
            <img
              data-trail-topo=""
              src="/images/trail/contours-geo.svg?v=21"
              alt=""
              className="absolute left-1/2 top-0 w-[min(1600px,400%)] max-w-none -translate-x-1/2 -translate-y-[30%] opacity-[0.5]"
              style={{ height: 'auto' }}
              decoding="async"
            />
          </div>

          {/* Period → footer spine (simple weave; scroll-draws like desktop). */}
          <svg
            className="pointer-events-none absolute inset-0 z-[5] h-full w-full overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <path
              ref={pathRef}
              stroke="#2F48D8"
              strokeWidth={HIKE_STROKE}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ opacity: pathD ? undefined : 0 }}
            />
          </svg>

          <div className="relative z-10 flex flex-col gap-24 px-4 pb-16 pt-8">
            {TRAIL_CARDS.map((card, i) => {
              const sectionId = TRAIL_SECTION_CARD_IDS[card.id];
              return (
                <div
                  key={card.id}
                  id={sectionId}
                  ref={setCardEl(i)}
                  className="w-full"
                  style={{ scrollMarginTop: sectionId ? 88 : undefined }}
                >
                  <TrailCard card={card} fill={fills[i]} />
                </div>
              );
            })}
          </div>

          {len > 0 && (
            <div
              ref={tipRef}
              data-trail-tip=""
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-[6] will-change-transform"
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
            </div>
          )}
        </div>
      )}
    </div>
  );
}
