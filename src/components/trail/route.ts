/**
 * Geometry for the trail. The route is built from pieces — a curve between two cards, or a
 * card's outline from where the route enters its top edge to where it leaves its bottom edge.
 * Each piece is tied to a band of page height (`k0`–`k1`): as the scroll target moves through
 * that band, the marker moves through the piece at an even pace, so it can run sideways along
 * a card's top and bottom edges as smoothly as it runs down the connectors.
 */

export type Pt = { x: number; y: number };

export type Piece = {
  pts: Pt[];
  /** cumulative length at each point, starting at 0 */
  cum: number[];
  len: number;
  /** total route length before this piece */
  start: number;
  k0: number;
  k1: number;
};

export type CardBox = { left: number; right: number; top: number; bottom: number };

/** Half the card's 4px border, so the route runs down the middle of the outline. */
const INSET = 2;
/** The card's 21px corner radius, measured at the middle of the border. */
const RADIUS = 21 - INSET;

export function line(a: Pt, b: Pt): Pt[] {
  return [a, b];
}

export function cubic(a: Pt, c1: Pt, c2: Pt, b: Pt, steps = 48): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push({
      x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
    });
  }
  return out;
}

function arc(cx: number, cy: number, r: number, fromDeg: number, toDeg: number, steps = 12): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((fromDeg + ((toDeg - fromDeg) * i) / steps) * Math.PI) / 180;
    out.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return out;
}

/** Straight run between two points, sampled so crossings (e.g. the hero edge) can be found exactly. */
function sideRun(a: Pt, b: Pt, steps = 16): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

/** Entry and exit points sit on the middle of the border. */
export function entryPoint(box: CardBox, x: number): Pt {
  return { x, y: box.top + INSET };
}
export function exitPoint(box: CardBox, x: number): Pt {
  return { x, y: box.bottom - INSET };
}

/** Around a card's outline: along the top edge, down one side, back along the bottom. */
export function outline(box: CardBox, xIn: number, xOut: number, side: 'left' | 'right'): Pt[] {
  const T = box.top + INSET;
  const B = box.bottom - INSET;
  const r = RADIUS;
  if (side === 'right') {
    const R = box.right - INSET;
    const topCorner = arc(R - r, T + r, r, -90, 0);
    const botCorner = arc(R - r, B - r, r, 0, 90);
    const sideStart = topCorner[topCorner.length - 1];
    const sideEnd = botCorner[0];
    return [
      { x: xIn, y: T },
      ...topCorner,
      ...sideRun(sideStart, sideEnd),
      ...botCorner.slice(1),
      { x: xOut, y: B },
    ];
  }
  const L = box.left + INSET;
  const topCorner = arc(L + r, T + r, r, -90, -180);
  const botCorner = arc(L + r, B - r, r, 180, 90);
  const sideStart = topCorner[topCorner.length - 1];
  const sideEnd = botCorner[0];
  return [
    { x: xIn, y: T },
    ...topCorner,
    ...sideRun(sideStart, sideEnd),
    ...botCorner.slice(1),
    { x: xOut, y: B },
  ];
}

export function makePiece(pts: Pt[], k0: number, k1: number, start: number): Piece {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  return { pts, cum, len: cum[cum.length - 1], start, k0, k1 };
}

/** The point a given distance into a piece. */
export function pointAt(piece: Piece, dist: number): Pt {
  const { pts, cum } = piece;
  if (dist <= 0) return pts[0];
  if (dist >= piece.len) return pts[pts.length - 1];
  let lo = 1;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < dist) lo = mid + 1;
    else hi = mid;
  }
  const seg = cum[lo] - cum[lo - 1];
  const t = seg === 0 ? 0 : (dist - cum[lo - 1]) / seg;
  return {
    x: pts[lo - 1].x + (pts[lo].x - pts[lo - 1].x) * t,
    y: pts[lo - 1].y + (pts[lo].y - pts[lo - 1].y) * t,
  };
}

export function toPathData(pieces: Piece[]): string {
  return pieces
    .flatMap((p) => p.pts)
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');
}
