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
  { id: 'spur-4', left: 508.5, top: 447.92, width: 236.5, src: '/images/trail/spur-4.svg' },
  { id: 'spur-5', left: 483, top: 1115.83, width: 652, src: '/images/trail/spur-5.svg' },
  { id: 'spur-6', left: 738, top: 1783.75, width: 528, src: '/images/trail/spur-6.svg' },
  { id: 'spur-7', left: 1276, top: 2451.67, width: 248.5, src: '/images/trail/spur-7.svg' },
  { id: 'spur-8', left: 830, top: 3119.58, width: 387.5, src: '/images/trail/spur-8.svg' },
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
      'Simplifying a migration for millions of Google Ads accounts',
    href: '/simplifying-a-migration-for-millions-of-google-ads-accounts',
    left: 743,
    // Equally spaced between first (−407.5) and last (3600): step 4007.5/6.
    top: 260.42,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[0].top,
  },
  {
    id: 'flexible-lift-confidence',
    kind: 'work',
    logo: 'google',
    title: 'Naming a brand lift metric that 89% of users understood',
    href: '/naming-a-brand-lift-metric-that-89-percent-of-users-understood',
    left: 1130,
    top: 928.33,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[1].top,
  },
  {
    id: 'expert-scheduling',
    kind: 'work',
    logo: 'intuit',
    title: 'Clearing the last step before tax experts get hired',
    href: '/clearing-the-last-step-before-tax-experts-get-hired',
    // Nudged right so the card clears the fixed left scrollspy.
    left: 280,
    top: 1596.25,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[2].top,
  },
  {
    id: 'about',
    kind: 'about',
    body: "I'm Kyle. I'm a Bay Area native and content designer with 10+ years across startups, agencies, Google, and Intuit. I design content for products that feel good to use.",
    left: 420,
    top: 2264.17,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[3].top,
  },
  {
    id: 'side',
    kind: 'work',
    logo: 'side',
    title: "Exploring what's next with new tools and experiments",
    linkLabel: 'See all projects',
    href: 'https://prspct.netlify.app/',
    // Nudged right so the card clears the fixed left scrollspy.
    left: 280,
    top: 2932.08,
    width: 675,
    height: 375,
    fillStartY: TRAIL_SPURS[4].top,
  },
  {
    id: 'community',
    kind: 'work',
    logo: 'community',
    title: 'Bringing content designers together to share the work',
    linkLabel: 'Join the next meetup',
    href: 'https://luma.com/calendar/cal-DiPODx1VSYDf3xR',
    // Right column after Side projects; sits above the Sandfly finish marker.
    left: 1090,
    top: 3600,
    width: 675,
    height: 375,
    fillStartY: 3600,
  },
];

/** Finish waypoint in Route-frame coordinates (start is the Get out. period). */
export const WAYPOINTS = {
  /** Matches path end / Sandfly Point (MILFORD_FINISH ≈ 548.496, 4039.95). */
  finish: { x: 548.496, y: 4039.95 },
};
