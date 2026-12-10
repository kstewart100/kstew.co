import React from 'react';

import {
  v2CaptionClassName,
  v2HeroColumnClassName,
  v2TitleClassName,
} from './styles';

export type CaseStudyHeroV2Props = {
  title: string;
  /** Omit for a title-only band with no overlapping screenshot. */
  src?: string;
  alt?: string;
  caption?: React.ReactNode;
  /** Quiet project facts rendered under the title. */
  meta?: React.ReactNode;
  /** Forwarded to TrailNav veil tracking. */
  bandRef?: React.Ref<HTMLElement>;
  className?: string;
};

/**
 * Cobalt title band + overlapping screenshot — echoes the trail hero/card seam
 * without the full-bleed photo treatment.
 */
export function CaseStudyHeroV2({
  title,
  src,
  alt,
  caption,
  meta,
  bandRef,
  className = '',
}: CaseStudyHeroV2Props) {
  return (
    <div className={`case-study-hero-v2 ${className}`.trim()}>
      <header
        ref={bandRef}
        className={`relative -mt-[4.5rem] overflow-hidden bg-cobalt pt-[calc(4.5rem+2.5rem)] text-paper md:pt-[calc(4.5rem+3.5rem)] ${
          src ? 'pb-28 md:pb-36' : 'pb-16 md:pb-20'
        }`}
      >
        <div className={`${v2HeroColumnClassName} relative z-10`}>
          <h1 className={v2TitleClassName}>{title}</h1>
          {meta ? <div className="mt-6 md:mt-8">{meta}</div> : null}
        </div>
      </header>

      {src ? (
        <figure
          className={`relative z-10 -mt-20 sm:-mt-24 md:-mt-28 ${v2HeroColumnClassName}`}
        >
          <img
            src={src}
            alt={alt ?? ''}
            loading="eager"
            decoding="async"
            className="block h-auto w-full max-w-full rounded-2xl bg-sheet shadow-[0px_14px_28px_rgba(19,27,61,0.18)]"
          />
          {caption ? (
            <figcaption className={v2CaptionClassName}>{caption}</figcaption>
          ) : null}
        </figure>
      ) : null}
    </div>
  );
}
