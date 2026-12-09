import React from 'react';
import { useLocation } from 'react-router-dom';
import {
  getCaseStudyByPath,
  getNextCaseStudy,
} from '../data/caseStudies';
import { CaseStudyLayout, documentCaseStudyH2ClassName } from './CaseStudyLayout';
import { WorkCard } from './WorkCard';

export function CaseStudyNav() {
  const { pathname } = useLocation();
  const current = getCaseStudyByPath(pathname);

  if (!current) {
    return null;
  }

  const next = getNextCaseStudy(current.slug);

  return (
    <CaseStudyLayout variant="document">
      <section
        aria-labelledby="case-study-nav-heading"
        className="mt-12 pt-12 md:mt-20 md:pt-20 border-t border-color-border-default"
      >
        <h2 id="case-study-nav-heading" className={`${documentCaseStudyH2ClassName} mb-8`}>
          Keep exploring
        </h2>

        <div className="work-card-grid grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          <WorkCard
            label={next.label}
            title={next.title}
            outcome={next.outcome}
            href={`/${next.slug}`}
          />
          <WorkCard label="Home" title="All case studies" href="/" linkLabel={null} />
        </div>
      </section>
    </CaseStudyLayout>
  );
}
