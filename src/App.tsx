import React, { useEffect } from 'react';
import { Navigate, Routes, Route, useLocation } from 'react-router-dom';
import { PageMeta } from './components/PageMeta';
import {
  CASE_STUDY_REDIRECTS,
  DEFAULT_PAGE_TITLE,
  SITE_DESCRIPTION,
  SITE_URL,
  absoluteUrl,
  caseStudies,
  getCaseStudyByPath,
} from './data/caseStudies';
import { Home } from './pages/Home';
import { HomeTrail } from './pages/HomeTrail';
import { Hike } from './pages/Hike';
import { ExpertScheduling } from './pages/ExpertScheduling';
import { ConversionGoalUpdates } from './pages/ConversionGoalUpdates';
import { FlexibleLiftConfidence } from './pages/FlexibleLiftConfidence';
import { MeasurementSetup } from './pages/MeasurementSetup';
import { NotFound } from './pages/NotFound';
import { Analytics } from './components/Analytics';
import { Header } from './components/Header';
import { PageTransition } from './components/PageTransition';

const CASE_STUDY_PAGES: Record<string, React.ReactElement> = {
  'getting-25-percent-more-advertisers-through-a-step-many-skip': (
    <MeasurementSetup />
  ),
  'simplifying-a-migration-for-millions-of-google-ads-accounts': (
    <ConversionGoalUpdates />
  ),
  'naming-a-brand-lift-metric-that-89-percent-of-users-understood': (
    <FlexibleLiftConfidence />
  ),
  'clearing-the-last-step-before-tax-experts-get-hired': <ExpertScheduling />,
};

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RoutePreviewMeta() {
  const { pathname } = useLocation();
  const caseStudy = getCaseStudyByPath(pathname);

  if (caseStudy) {
    return (
      <PageMeta
        title={caseStudy.pageTitle}
        description={caseStudy.description}
        url={`${SITE_URL}/${caseStudy.slug}`}
        image={absoluteUrl(caseStudy.previewImage)}
      />
    );
  }

  if (pathname === '/') {
    return (
      <PageMeta
        title={DEFAULT_PAGE_TITLE}
        description={SITE_DESCRIPTION}
        url={`${SITE_URL}/`}
        image={absoluteUrl('/og-image.png?v=3')}
      />
    );
  }

  if (pathname === '/v2') {
    return (
      <PageMeta
        title={`${DEFAULT_PAGE_TITLE} (preview)`}
        description={SITE_DESCRIPTION}
        url={`${SITE_URL}/v2`}
        image={absoluteUrl('/og-image.png?v=3')}
        robots="noindex, nofollow"
      />
    );
  }

  if (pathname === '/v2/hike') {
    return (
      <PageMeta
        title={`Milford Track · GPS sandbox`}
        description="Topo + Strava GPS path sandbox for the Milford Track homepage."
        url={`${SITE_URL}/v2/hike`}
        image={absoluteUrl('/og-image.png?v=3')}
        robots="noindex, nofollow"
      />
    );
  }

  return (
    <PageMeta
      title={`Page not found — Kyle Stewart`}
      description={SITE_DESCRIPTION}
      url={`${SITE_URL}${pathname}`}
      image={absoluteUrl('/og-image.png?v=3')}
    />
  );
}

export default function App() {
  const { pathname } = useLocation();
  // Old Header only on the legacy home; trail chrome owns every other surface (incl. 404).
  const hideSiteHeader = pathname !== '/';

  return (
    <>
      <ScrollToTop />
      <RoutePreviewMeta />
      <Analytics />
      {!hideSiteHeader && <Header />}
      <PageTransition>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/v2" element={<HomeTrail />} />
          <Route path="/v2/hike" element={<Hike />} />
          {caseStudies.map((study) => (
            <Route
              key={study.slug}
              path={`/${study.slug}`}
              element={CASE_STUDY_PAGES[study.slug]}
            />
          ))}
          {Object.entries(CASE_STUDY_REDIRECTS).map(([from, to]) => (
            <Route
              key={from}
              path={`/${from}`}
              element={<Navigate to={`/${to}`} replace />}
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransition>
    </>
  );
}
