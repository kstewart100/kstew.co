import type { ReactNode } from 'react';
import { Children, isValidElement } from 'react';

import { v2BodyClassName, v2H3ClassName } from './styles';

export type CopyDecisionRow = {
  copy: ReactNode;
  status: ReactNode;
  decision: string;
};

const labelClassName =
  'font-heading text-[18px] font-semibold leading-normal text-ink';

const contentClassName = v2BodyClassName;

const cellBaseClassName =
  'text-left align-top p-4 border-r border-mist min-w-[7.5rem] bg-sheet last:border-r-0';

const cellClassName = `${cellBaseClassName} border-b`;

const headerClassName = `${labelClassName} text-left p-4 border-b border-r border-mist min-w-[7.5rem] bg-sand last:border-r-0`;

const cardClassName =
  'border border-mist bg-sheet overflow-hidden rounded-2xl';

const tableShellClassName =
  'overflow-hidden rounded-2xl border border-mist bg-sheet';

const cardSectionClassName = 'px-4 py-4';

const statusPillBaseClassName =
  'inline-flex items-center border px-2.5 py-0.5 font-heading text-[14px] font-medium leading-normal rounded-full';

const statusPillToneClassName = {
  rejected: 'bg-mist/60 border-mist text-ink/70',
  final: 'bg-cobalt text-paper border-cobalt',
} as const;

function statusText(status: ReactNode): string {
  if (typeof status === 'string' || typeof status === 'number') {
    return String(status);
  }

  if (isValidElement<{ children?: ReactNode }>(status)) {
    return Children.toArray(status.props.children)
      .map((child) => statusText(child))
      .join('')
      .trim();
  }

  return Children.toArray(status)
    .map((child) => statusText(child))
    .join('')
    .trim();
}

function StatusPill({ status }: { status: ReactNode }) {
  const label = statusText(status);
  const tone = /final/i.test(label) ? 'final' : 'rejected';

  return (
    <span className={`${statusPillBaseClassName} ${statusPillToneClassName[tone]}`}>
      {label || status}
    </span>
  );
}

export function CopyDecisionTableV2({
  title,
  rows,
  copyColumnLabel = 'Proposed copy',
}: {
  title?: string;
  rows: CopyDecisionRow[];
  copyColumnLabel?: string;
}) {
  return (
    <>
      {title ? <h3 className={v2H3ClassName}>{title}</h3> : null}

      <div className={`space-y-4 md:hidden ${title ? 'mt-4' : ''}`}>
        {rows.map((row, index) => (
          <article key={index} className={cardClassName}>
            <div
              className={`${cardSectionClassName} flex items-center justify-between gap-3`}
            >
              <p className={labelClassName}>Status</p>
              <StatusPill status={row.status} />
            </div>

            <div className="mx-4 border-t border-mist" />

            <div className={`${cardSectionClassName} ${contentClassName}`}>
              {row.copy}
            </div>

            <div className="mx-4 border-t border-mist" />

            <div className={cardSectionClassName}>
              <p className={`${labelClassName} mb-1`}>Design decision</p>
              <div className={contentClassName}>{row.decision}</div>
            </div>
          </article>
        ))}
      </div>

      <div className={`hidden md:block ${title ? 'mt-4' : ''}`}>
        <div className={`mt-4 overflow-x-auto ${tableShellClassName}`}>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th scope="col" className={headerClassName}>
                  {copyColumnLabel}
                </th>
                <th scope="col" className={headerClassName}>
                  Status
                </th>
                <th scope="col" className={headerClassName}>
                  Design decision
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const rowCellClassName =
                  index === rows.length - 1 ? cellBaseClassName : cellClassName;

                return (
                  <tr key={index}>
                    <td className={`${contentClassName} ${rowCellClassName}`}>
                      {row.copy}
                    </td>
                    <td className={rowCellClassName}>
                      <StatusPill status={row.status} />
                    </td>
                    <td className={`${contentClassName} ${rowCellClassName}`}>
                      {row.decision}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
