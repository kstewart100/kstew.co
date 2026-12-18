export type TrailCardData = {
  id: string;
  kind: 'work' | 'about';
  logo?: 'google' | 'intuit' | 'side' | 'community';
  title?: string;
  /** About-card body (kind === 'about'). */
  body?: string;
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
  // Tops track the vertical mid of the equally spaced cards they feed.
  { id: 'spur-4', left: 508.5, top: 581.5, width: 236.5, src: '/images/trail/spur-4.svg' },
  { id: 'spur-5', left: 483, top: 1383, width: 652, src: '/images/trail/spur-5.svg' },
  { id: 'spur-6', left: 738, top: 2184.5, width: 528, src: '/images/trail/spur-6.svg' },
  { id: 'spur-8', left: 830, top: 2986, width: 387.5, src: '/images/trail/spur-8.svg' },
];

export const TRAIL_CARDS: TrailCardData[] = [
  {
    id: 'measurement-setup',
    kind: 'work',
    logo: 'google',
    title: 'Getting 25% more advertisers through a step many skip',
    href: '/getting-25-percent-more-advertisers-through-a-step-many-skip',
    // Nudged right so the card clears the fixed left scrollspy.
    left: 280,
    // 1/3 of the card hangs above the trail/hero seam (TRAIL_CROP_Y_MIN − height/3).
    top: -407.5,
    width: 675,
    height: 375,
    // Spine geometry runs under this card (card paints over it); fill starts at the top edge.
    fillStartY: -407.5,
  },
  {
    id: 'conversion-goal-updates',
    kind: 'work',
    logo: 'google',
    title:
      'Simplifying a Google Ads migration at scale',
    href: '/simplifying-a-google-ads-migration-at-scale',
    // Straddles the boat spine between Boat Harbour (y≈118) and Glade Wharf (y≈729).
    left: 320,
    top: 245,
    width: 675,
    height: 375,
    fillStartY: 245,
  },
  {
    id: 'flexible-lift-confidence',
    kind: 'work',
    logo: 'google',
    title: 'Naming a brand lift metric that 89% of users understood',
    href: '/naming-a-brand-lift-metric-that-89-percent-of-users-understood',
    // Straddles the Clinton Valley spine below Clinton Hut (y≈1087).
    left: 367,
    top: 1215,
    width: 675,
    height: 375,
    fillStartY: 1215,
  },
  {
    id: 'expert-scheduling',
    kind: 'work',
    logo: 'intuit',
    title: 'Clearing the last step before tax experts get hired',
    href: '/clearing-the-last-step-before-tax-experts-get-hired',
    // Straddles the spine climbing toward Mintaro Hut (y≈2262), leaving the pass uncovered.
    left: 950,
    top: 1785,
    width: 675,
    height: 375,
    fillStartY: 1785,
  },
  {
    id: 'side',
    kind: 'work',
    logo: 'side',
    title: "Exploring what's next with new tools and experiments",
    linkLabel: 'See all projects',
    href: '/exploring-whats-next-with-tools-and-experiments',
    // Straddles the Arthur Valley spine below Dumpling Hut (y≈2802).
    left: 1050,
    top: 2930,
    width: 675,
    height: 375,
    fillStartY: 2930,
  },
  {
    id: 'community',
    kind: 'work',
    logo: 'community',
    title: 'Bringing content designers together to share the work',
    linkLabel: 'Join the next meetup',
    href: 'https://luma.com/calendar/cal-DiPODx1VSYDf3xR',
    // Straddles the final spine leg above Sandfly Point (y≈4040).
    left: 500,
    top: 3530,
    width: 675,
    height: 375,
    fillStartY: 3530,
  },
];

/** Finish waypoint in Route-frame coordinates (start is the Get out. period). */
export const WAYPOINTS = {
  /** Matches path end / Sandfly Point (MILFORD_FINISH ≈ 548.496, 4039.95). */
  finish: { x: 548.496, y: 4039.95 },
};
