/**
 * Trip easter-egg markers along the Milford spine.
 * Each marker links to a photo anchor; the dot sits on the closest path
 * point to that photo’s center (computed at measure time — not hard-coded).
 */

export type TripLabelSide = 'left' | 'right';

/** Material Symbol files in `/images/trail/icons/`. */
export type TripIconName =
  | 'boat'
  | 'trail-sign'
  | 'hut'
  | 'mountain'
  | 'sunny'
  | 'waterfall'
  | 'waves';

/** Photo layout in Route-frame coordinates (1939.2 × 4052). */
export type TrailPhoto = {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

export type TripMarker = {
  id: string;
  /** Bold placard title (Hanken Grotesk Bold). */
  title?: string;
  /** Regular body line. */
  body?: string;
  /** Which side of the path-dot the label sits on. */
  side: TripLabelSide;
  /** Matches a `TrailPhoto.id`. */
  photo: string;
  /**
   * Which visit along the GPS spine to anchor on (1-indexed). Default 1.
   * Used for out-and-backs (e.g. Sutherland junction) that cross a spot twice.
   */
  pass?: number;
  /** Cobalt path dot. Default true; set false to keep the placard only. */
  dot?: boolean;
  /** Material story icons shown in the placard (path-adjacent first). */
  icons: TripIconName[];
};

/** Sample along the drawn hike (artboard coords + path length). */
export type PathVisitSample = { x: number; y: number; len: number };

/**
 * Nth time the path comes nearest to (px, py). Out-and-backs (e.g.
 * Sutherland) cross the same spot more than once; `visit` picks which.
 */
export function pathVisitNearest(
  pts: PathVisitSample[],
  px: number,
  py: number,
  visit = 1,
): PathVisitSample {
  if (!pts.length) return { x: 0, y: 0, len: 0 };

  const dists = pts.map((s) => ({
    ...s,
    dist: (s.x - px) ** 2 + (s.y - py) ** 2,
  }));
  let globalMin = dists[0].dist;
  for (const s of dists) {
    if (s.dist < globalMin) globalMin = s.dist;
  }
  // Artboard units: stay near the true closest approach, not the whole zig-zag.
  const nearR2 = Math.max(Math.sqrt(globalMin) + 20, 20) ** 2;

  type Cluster = typeof dists;
  const clusters: Cluster[] = [];
  let cur: Cluster | null = null;
  for (const s of dists) {
    if (s.dist <= nearR2) {
      if (!cur) cur = [s];
      else cur.push(s);
    } else if (cur) {
      clusters.push(cur);
      cur = null;
    }
  }
  if (cur) clusters.push(cur);

  const MERGE_GAP = 120;
  const visits: PathVisitSample[] = [];
  for (const cluster of clusters) {
    let best = cluster[0];
    for (const s of cluster) {
      if (s.dist < best.dist) best = s;
    }
    const prev = visits[visits.length - 1];
    if (!prev || best.len - prev.len > MERGE_GAP) {
      visits.push({ x: best.x, y: best.y, len: best.len });
    } else if (best.dist < (prev.x - px) ** 2 + (prev.y - py) ** 2) {
      visits[visits.length - 1] = { x: best.x, y: best.y, len: best.len };
    }
  }

  if (!visits.length) {
    let best = dists[0];
    for (const s of dists) {
      if (s.dist < best.dist) best = s;
    }
    return { x: best.x, y: best.y, len: best.len };
  }

  const index = Math.min(Math.max(visit, 1), visits.length) - 1;
  return visits[index];
}

/**
 * Photo anchors beside the track (centers drive closest-path lookup).
 * Kept separate from marker copy so layout can move without rewriting labels.
 */
/** Photo rects centered on user-placed path points (DEBUG pill). */
const PW = 200;
const PH = 150;
function photoAt(id: string, cx: number, cy: number): TrailPhoto {
  return { id, left: cx - PW / 2, top: cy - PH / 2, width: PW, height: PH };
}

export const TRAIL_PHOTOS: TrailPhoto[] = [
  // On the spine just below the first Google card (measurement-setup bottom ≈ −32.5).
  photoAt('boat', 340, 90),
  photoAt('glade', 81, 728), // Glade Wharf
  photoAt('clinton', 282, 1081), // Clinton Hut
  photoAt('mintaro', 1514, 2268), // Mintaro Hut
  photoAt('mackinnon', 1540, 2347), // Mackinnon Pass
  photoAt('waterfalls', 1859, 2392), // Sutherland Falls
  photoAt('dumpling', 1632, 2800), // Dumpling Hut
  photoAt('sandfly', 548.5, 4040), // Sandfly Point / finish
];

/** Marker copy in trail order — matches Figma “All story points”. */
export const TRAIL_TRIP_MARKERS: TripMarker[] = [
  {
    id: 'boat',
    title: 'Boat Harbour',
    body: 'Te Anau Downs → Glade Wharf.',
    side: 'right',
    photo: 'boat',
    icons: ['boat'],
    dot: false,
  },
  {
    id: 'glade',
    title: 'Glade Wharf',
    body: 'The start of the hike.',
    side: 'right',
    photo: 'glade',
    icons: ['trail-sign'],
  },
  {
    id: 'clinton',
    title: 'Clinton Hut (night 1)',
    body: 'Sandflies and brilliant stars.',
    side: 'right',
    photo: 'clinton',
    icons: ['hut'],
  },
  {
    id: 'mintaro',
    title: 'Mintaro Hut (night 2)',
    side: 'left',
    photo: 'mintaro',
    icons: ['hut'],
  },
  {
    id: 'mackinnon',
    title: 'Mackinnon Pass',
    body: '1,154 m. Gorgeous views!',
    side: 'left',
    photo: 'mackinnon',
    icons: ['mountain'],
  },
  {
    id: 'waterfalls',
    title: 'Sutherland Falls',
    body: "Side quest to see NZ's tallest waterfall.",
    side: 'left',
    photo: 'waterfalls',
    icons: ['waterfall'],
  },
  {
    id: 'dumpling',
    title: 'Dumpling Hut (night 3)',
    body: 'The rain started.',
    side: 'left',
    photo: 'dumpling',
    icons: ['hut'],
  },
  {
    id: 'sandfly',
    title: 'Sandfly Point',
    body: 'Clear skies, pumping waterfalls.',
    side: 'right',
    photo: 'sandfly',
    icons: ['trail-sign'],
  },
];

/** Same type ramp as the footer “Made with care…” line (body ≥16px). */
export const TRIP_LABEL_CLASS = 'text-base leading-[1.6]';

/**
 * Mini placard — paper/cobalt language from Figma Story Point Card.
 * Pad 12/8, type 14/1.6, elev shadow Y8 blur16 @ 14% (blur = 2× offset).
 */
export const TRIP_CARD_CLASS =
  'inline-flex w-max max-w-[15.5rem] rounded-[12px] bg-paper px-3 py-2 text-[14px] leading-[1.6] text-cobalt shadow-[0px_8px_16px_rgba(19,27,61,0.14)]';

export function tripIconSrc(name: TripIconName): string {
  // Waterfall ships as a PNG mask (alpha silhouette); others are Material SVGs.
  if (name === 'waterfall') return '/images/trail/icons/waterfall.png';
  return `/images/trail/icons/${name}.svg`;
}

export function trailPhotoById(id: string): TrailPhoto | undefined {
  return TRAIL_PHOTOS.find((p) => p.id === id);
}

export function photoCenter(photo: TrailPhoto): { x: number; y: number } {
  return {
    x: photo.left + photo.width / 2,
    y: photo.top + photo.height / 2,
  };
}
