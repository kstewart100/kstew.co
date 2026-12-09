import React from 'react';
import { Link } from 'react-router-dom';
import {
  CompanyWordmark,
  hasCompanyWordmark,
} from './CompanyWordmark';

export interface WorkCardProps {
  label: string;
  title: string;
  href: string;
  outcome?: string;
  /** Footer CTA. Defaults to "Read case study". Pass null to hide. */
  linkLabel?: string | null;
}

export function WorkCard({
  label,
  title,
  href,
  outcome,
  linkLabel = 'Read case study',
}: WorkCardProps) {
  return (
    <Link
      to={href}
      className="work-card group flex flex-col h-full min-h-[260px] md:min-h-[320px] bg-color-bg-card p-8 md:p-12 border rounded-surface"
    >
      <div className="mb-8">
        {hasCompanyWordmark(label) ? (
          <CompanyWordmark
            name={label}
            className={
              label === 'Google' ? 'h-8 w-auto text-current' : 'h-7 w-auto text-current'
            }
          />
        ) : (
          <span className="font-mono text-[28px] text-current">{label}</span>
        )}
      </div>
      <h3 className="text-[22px] md:text-[28px] font-heading font-semibold text-current leading-snug">
        {title}
      </h3>
      {outcome ? (
        <p className="mt-4 font-body text-[18px] leading-snug text-current/70">
          {outcome}
        </p>
      ) : null}
      {linkLabel ? (
        <p className="mt-auto pt-8 font-body text-[18px] font-medium leading-snug text-current">
          {linkLabel}{' '}
          <span className="inline-block transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1">
            →
          </span>
        </p>
      ) : null}
    </Link>
  );
}
