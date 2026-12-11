import { useRef, type CSSProperties, type ReactNode } from 'react';

import { TRAIL_CARDS } from '../trail/cards';
import { ARTBOARD_W } from '../trail/pathData';
import { TrailFooter, TrailNav } from '../trail/TrailChrome';
import { v2FlowClassName } from './styles';

/** Match trail homepage rail inset so nav/footer align with `/`. */
const TRAIL_INLINE_PAD = `calc(min(100vw, 1920px) * ${TRAIL_CARDS[0].left} / ${ARTBOARD_W})`;

type CaseStudyShellV2Props = {
  children: (bandRef: React.RefObject<HTMLElement | null>) => ReactNode;
};

/** Shared chrome for case studies — trail nav, paper canvas, Let’s get out there footer. */
export function CaseStudyShellV2({ children }: CaseStudyShellV2Props) {
  const bandRef = useRef<HTMLElement>(null);

  return (
    <div
      className="home-trail min-w-0 bg-paper font-heading text-ink antialiased"
      style={{ '--trail-inline': TRAIL_INLINE_PAD } as CSSProperties}
    >
      <TrailNav veilTargetRef={bandRef} />
      <main id="main-content" className="pb-16 lg:pb-24">
        <div className={v2FlowClassName}>{children(bandRef)}</div>
      </main>
      <TrailFooter />
    </div>
  );
}
