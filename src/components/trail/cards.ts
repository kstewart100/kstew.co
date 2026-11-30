export type TrailCardData = {
  id: string;
  kind: 'work' | 'about';
  logo?: 'google' | 'intuit' | 'side';
  title?: string;
  stat?: string;
  outcome?: string;
  tags?: string[];
  linkLabel?: string;
  href?: string;
  /** Figma Route-frame position (artboard 1939.2 × 4052). */
  left: number;
  top: number;
  width: number;
  height: number;
  /** @deprecated Desktop fill uses farthest path Y vs the card box; kept for debug compare. */
  fillStartY: number;
};

/** Shared card fill: marker Y (or farthest-down path Y) through [startY, endY]. */
export function cardFillProgress(markerY: number, startY: number, endY: number): number {
  return Math.min(Math.max((markerY - startY) / (endY - startY || 1), 0), 1);
}

/** Spur lines from Figma (Vectors 4–8), in Route-frame coordinates. */
export type TrailSpur = {
  id: string;
  left: number;
  top: number;
  width: number;
  src: string;
};

export const TRAIL_SPURS: TrailSpur[] = [
  // Trimmed so the spine-side end T-junctions on the track centerline (was overshooting).
  { id: 'spur-4', left: 508.5, top: 537, width: 236.5, src: '/images/trail/spur-4.svg' },
  { id: 'spur-5', left: 483, top: 1291.75, width: 652, src: '/images/trail/spur-5.svg' },
  { id: 'spur-6', left: 738, top: 1904, width: 528, src: '/images/trail/spur-6.svg' },
  { id: 'spur-7', left: 1276, top: 2613, width: 248.5, src: '/images/trail/spur-7.svg' },
  { id: 'spur-8', left: 830, top: 3414.25, width: 387.5, src: '/images/trail/spur-8.svg' },
];

export const TRAIL_CARDS: TrailCardData[] = [
  {
    id: 'measurement-setup',
    kind: 'work',
    logo: 'google',
    title: 'Making an easy\u2011to\u2011skip step worth finishing',
    stat: '25%',
    outcome: 'more people measure their ads correctly',
    href: '/measurement-setup',
    left: 179,
    top: -216,
    width: 675,
    height: 375,
    // Spine geometry runs under this card (card paints over it); fill starts at the top edge.
    fillStartY: -216,
  },
  {
    id: 'conversion-goal-updates',
    kind: 'work',
    logo: 'google',
    title: 'Turning a migration chore into a clear yes',
    outcome: 'From flipping each setting to a review and approve',
    href: '/conversion-goal-updates',
    left: 743,
    top: 353,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[0].top,
  },
  {
    id: 'flexible-lift-confidence',
    kind: 'work',
    logo: 'google',
    title: 'A metric name that works for statisticians and everyone else',
    stat: '90%',
    outcome: 'of people got the name with no help',
    href: '/flexible-lift-confidence',
    left: 1130,
    top: 1096,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[1].top,
  },
  {
    id: 'expert-scheduling',
    kind: 'work',
    logo: 'intuit',
    title: 'Less reading, easier scheduling',
    outcome: 'Plain guidance so tax pros can set their own schedules',
    href: '/expert-scheduling',
    left: 63,
    top: 1716,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[2].top,
  },
  {
    id: 'about',
    kind: 'about',
    left: 420,
    top: 2429,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[3].top,
  },
  {
    id: 'side',
    kind: 'work',
    logo: 'side',
    title: 'Experiments, tools, and community work',
    tags: ['Meetups', 'Career assistant', 'Skills library', 'Writing'],
    linkLabel: 'See all projects',
    left: 155,
    top: 3232,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[4].top,
  },
];

/** Finish waypoint in Route-frame coordinates (start is the Get out. period). */
export const WAYPOINTS = {
  /** Matches path end / Sandfly Point (MILFORD_PATH_D last point ≈ 411, 4040). */
  finish: { x: 411, y: 4040 },
};
