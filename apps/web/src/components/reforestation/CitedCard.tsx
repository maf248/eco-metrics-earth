import type { ReactNode } from 'react';

import { OriginCredit } from '@/components/OriginCredit';
import type { DataSourceOrigin } from '@eco-metrics/shared';

interface CitedCardProps {
  testId: string;
  title: string;
  /** The figure in words, from the payload. */
  children: ReactNode;
  /** The producer, title, license, notice and disclaimer of the cited work. */
  origin: DataSourceOrigin;
}

/**
 * A figure cited from a report or paper: the number in a sentence and, directly under it, the
 * credit of its origin. Nothing of the source is reproduced.
 */
export function CitedCard({ testId, title, children, origin }: Readonly<CitedCardProps>) {
  return (
    <li
      data-testid={testId}
      className="rounded-xl border border-line-strong bg-surface-raised p-4 text-sm text-fg-body"
    >
      <h3 className="mb-1 text-base font-semibold text-fg">{title}</h3>
      <p>{children}</p>
      <p className="mt-2 text-xs text-fg-muted">
        <OriginCredit origin={origin} testId={`${testId}-credit`} />
      </p>
    </li>
  );
}
