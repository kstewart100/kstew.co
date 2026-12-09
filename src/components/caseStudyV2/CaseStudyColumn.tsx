import React from 'react';

import {
  v2CaptionClassName,
  v2ColumnClassName,
  v2HeroColumnClassName,
} from './styles';

type CaseStudyColumnProps = {
  children: React.ReactNode;
  caption?: React.ReactNode;
  className?: string;
  /** 900px breakout for images and tables. Default is the 700px reading column. */
  wide?: boolean;
};

/** Reading column (700px) or media breakout (900px) for V2 case studies. */
export function CaseStudyColumn({
  children,
  caption,
  className = '',
  wide = false,
}: CaseStudyColumnProps) {
  const columnClass = wide ? v2HeroColumnClassName : v2ColumnClassName;

  return (
    <div className={`${columnClass} ${className}`.trim()}>
      <div className="w-full text-left">{children}</div>
      {caption ? (
        <div className="mt-3 mb-2 w-full">
          {typeof caption === 'string' ? (
            <p className={v2CaptionClassName}>{caption}</p>
          ) : (
            caption
          )}
        </div>
      ) : null}
    </div>
  );
}
