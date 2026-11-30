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
  /**
   * When both title and body are set, force a line break after the title.
   * Default true. Set false to let title + body wrap as one flow (Clinton).
   */
  titleBreak?: boolean;
  /** Which side of the path-dot the label sits on. */
  side: TripLabelSide;
  /** Matches a `TrailPhoto.id`. */
  photo: string;
  /** Cobalt path dot. Default true; set false to keep the placard only. */
  dot?: boolean;
  /** Material story icons shown in the placard (path-adjacent first). */
  icons: TripIconName[];
};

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
  photoAt('boat', 617, -392), // n=31 Boated to the trailhead
  photoAt('glade', 149, 910), // n=250 Trailhead
  photoAt('clinton', 360, 1117), // n=299 Clinton hut
  photoAt('mintaro', 1536, 2351), // n=544 Mintaro hut
  photoAt('mackinnon', 1547, 2571), // n=630 Mackinnon pass
  photoAt('dumpling', 1553, 2968), // n=755 Dumpling hut
  photoAt('waterfalls', 1237, 3406), // n=849 waterfalls
  photoAt('sandfly', 411, 4040), // n=1000 Sandfly Point
];

/** Marker copy in trail order — matches Figma “All story points”. */
export const TRAIL_TRIP_MARKERS: TripMarker[] = [
  {
    id: 'boat',
    body: 'Boated to the trailhead.',
    side: 'right',
    photo: 'boat',
    dot: false,
    icons: ['boat'],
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
    title: 'Night 1 at Clinton Hut',
    body: 'Sandflies and brilliant stars.',
    titleBreak: false,
    side: 'right',
    photo: 'clinton',
    icons: ['hut'],
  },
  {
    id: 'mintaro',
    title: 'Night 2 at Mintaro Hut.',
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
    id: 'dumpling',
    title: 'Night 3 at Dumpling Hut',
    body: 'The rain started to come in.',
    side: 'left',
    photo: 'dumpling',
    icons: ['hut'],
  },
  {
    id: 'waterfalls',
    body: 'The sun started to peak.',
    side: 'right',
    photo: 'waterfalls',
    dot: false,
    icons: ['sunny'],
  },
  {
    id: 'sandfly',
    title: 'Sandfly Point at Milford Sound.',
    body: 'Clear skies, pumping waterfalls.',
    side: 'right',
    photo: 'sandfly',
    icons: ['waves'],
  },
];

/** Same type ramp as the footer “Made with care…” line (`text-sm leading-[1.6]`). */
export const TRIP_LABEL_CLASS = 'text-sm leading-[1.6]';

/**
 * Mini placard — paper/cobalt language from Figma Story Point Card.
 * Width hugs content (no clamp) so titles/bodies never truncate.
 */
export const TRIP_CARD_CLASS =
  'inline-flex w-max max-w-[15.5rem] items-start gap-2 rounded-[12px] bg-paper px-3 py-2 text-cobalt shadow-[0px_8px_12px_rgba(19,27,61,0.14)]';

export function tripIconSrc(name: TripIconName): string {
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
