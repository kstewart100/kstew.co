import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { PageMeta } from './components/PageMeta';
import {
  DEFAULT_PAGE_TITLE,
  SITE_DESCRIPTION,
  SITE_URL,
  absoluteUrl,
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
  const hideSiteHeader = pathname === '/v2' || pathname === '/v2/hike';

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
          <Route path="/expert-scheduling" element={<ExpertScheduling />} />
          <Route path="/conversion-goal-updates" element={<ConversionGoalUpdates />} />
          <Route path="/flexible-lift-confidence" element={<FlexibleLiftConfidence />} />
          <Route path="/measurement-setup" element={<MeasurementSetup />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransition>
    </>
  );
}
