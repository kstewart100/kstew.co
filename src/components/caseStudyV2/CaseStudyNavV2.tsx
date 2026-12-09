import { getCaseStudyByPath, getNextCaseStudy } from '../../data/caseStudies';
import { CaseStudyColumn } from './CaseStudyColumn';
import { ExploreCard } from './ExploreCard';
import { v2H2ClassName } from './styles';

type CaseStudyNavV2Props = {
  /** V1 slug used to look up next study (e.g. `measurement-setup`). */
  slug: string;
};

function logoForLabel(label: string): 'google' | 'intuit' | undefined {
  if (/google/i.test(label)) return 'google';
  if (/intuit/i.test(label)) return 'intuit';
  return undefined;
}

export function CaseStudyNavV2({ slug }: CaseStudyNavV2Props) {
  const current = getCaseStudyByPath(`/${slug}`);
  if (!current) return null;

  const next = getNextCaseStudy(current.slug);

  return (
    <CaseStudyColumn wide>
      <section
        aria-labelledby="case-study-nav-heading"
        className="mt-12 pt-12 md:mt-20 md:pt-20"
      >
        <h2 id="case-study-nav-heading" className={`${v2H2ClassName} mb-8 mt-0`}>
          Keep exploring
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
          <ExploreCard
            logo={logoForLabel(next.label)}
            title={next.title}
            href={`/${next.slug}`}
          />
          <ExploreCard
            logo="home"
            title="All case studies"
            href="/v2"
            linkLabel="View the trail"
          />
        </div>
      </section>
    </CaseStudyColumn>
  );
}
