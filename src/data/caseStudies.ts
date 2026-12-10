export const SITE_URL = 'https://kstew.co';
export const DEFAULT_PAGE_TITLE = 'Kyle Stewart · Senior Content Designer';
export const SITE_DESCRIPTION =
  'Content design for products that feel good to use.';

export interface CaseStudy {
  slug: string;
  label: string;
  title: string;
  pageTitle: string;
  previewImage: string;
  description: string;
}

export const caseStudies: CaseStudy[] = [
  {
    slug: 'getting-25-percent-more-advertisers-through-a-step-many-skip',
    label: 'Google',
    title: 'Getting 25% more advertisers through a step many skip',
    pageTitle:
      'Getting 25% more advertisers through a step many skip — Kyle Stewart',
    previewImage: '/images/case-studies/measurement-setup/image.png',
    description:
      'Conversion measurement is the backbone of Google Ads automated bidding—yet more than a quarter of advertisers historically launched without it. Elevating setup into onboarding with plain-language guidance drove a ~25% lift in completion.',
  },
  {
    slug: 'simplifying-a-google-ads-migration-at-scale',
    label: 'Google',
    title:
      'Simplifying a Google Ads migration at scale',
    pageTitle:
      'Simplifying a Google Ads migration at scale — Kyle Stewart',
    previewImage: '/images/case-studies/conversion-goal-updates/hero.png',
    description:
      'When Universal Analytics retired, advertisers across millions of Google Ads accounts had to switch conversion goals without disrupting live campaigns. Content design turned row-by-row updates into a clear recommendation to review and approve.',
  },
  {
    slug: 'naming-a-brand-lift-metric-that-89-percent-of-users-understood',
    label: 'Google',
    title: 'Naming a brand lift metric that 89% of users understood',
    pageTitle:
      'Naming a brand lift metric that 89% of users understood — Kyle Stewart',
    previewImage: '/images/case-studies/flexible-lift-confidence/image.png',
    description:
      'Brand lift campaigns often returned vague insights. Naming “Certainty of lift” so both novices and experts could understand the metric from the product itself—confirmed by 89% in a pre-launch survey.',
  },
  {
    slug: 'clearing-the-last-step-before-tax-experts-get-hired',
    label: 'Intuit',
    title: 'Clearing the last step before tax experts get hired',
    pageTitle:
      'Clearing the last step before tax experts get hired — Kyle Stewart',
    previewImage: '/images/case-studies/expert-scheduling/hero-group-3766.png',
    description:
      'Submitting a schedule is the last step before a TurboTax Live expert is hired. A content redesign cut the wall of rules and put guidance where experts needed it.',
  },
  {
    slug: 'exploring-whats-next-with-tools-and-experiments',
    label: 'Side projects',
    title: 'Exploring what’s next with tools and experiments',
    pageTitle:
      'Exploring what’s next with tools and experiments — Kyle Stewart',
    previewImage: '/og-image.png?v=6',
    description:
      'Four tools I designed and built to explore what new AI tools can actually do. All four follow the same rules: facts first, sources named, and the decision left to me.',
  },
];

/** Old feature slugs → title-based paths (bookmarks / external links). */
export const CASE_STUDY_REDIRECTS: Record<string, string> = {
  'measurement-setup':
    'getting-25-percent-more-advertisers-through-a-step-many-skip',
  'conversion-goal-updates':
    'simplifying-a-google-ads-migration-at-scale',
  'flexible-lift-confidence':
    'naming-a-brand-lift-metric-that-89-percent-of-users-understood',
  'expert-scheduling': 'clearing-the-last-step-before-tax-experts-get-hired',
  'v2/getting-25-percent-more-advertisers-through-a-step-many-skip':
    'getting-25-percent-more-advertisers-through-a-step-many-skip',
};

const caseStudyBySlug = Object.fromEntries(
  caseStudies.map((study) => [study.slug, study]),
) as Record<string, CaseStudy>;

export function getCaseStudyByPath(pathname: string): CaseStudy | undefined {
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  return slug ? caseStudyBySlug[slug] : undefined;
}

export function getNextCaseStudy(slug: string): CaseStudy {
  const index = caseStudies.findIndex((study) => study.slug === slug);
  if (index === -1) {
    return caseStudies[0];
  }
  return caseStudies[(index + 1) % caseStudies.length];
}

export function absoluteUrl(path: string): string {
  return path.startsWith('http') ? path : `${SITE_URL}${path}`;
}
