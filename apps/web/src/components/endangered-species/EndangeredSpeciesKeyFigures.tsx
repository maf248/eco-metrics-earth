import type { ReactNode } from 'react';

import { KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import { formatUtcDate } from '@/lib/formatUtcDate';
import { buildKeyFigures } from '@/lib/redListFigures';
import type { RedListData } from '@eco-metrics/shared';

const KEY_FIGURES_HEADING_ID = 'endangered-species-key-figures-heading';

interface EndangeredSpeciesKeyFiguresProps {
  data: RedListData;
  /** A stale notice, placed directly under the heading. */
  notice?: ReactNode;
  /** The "Data:" attribution, placed at the end of the panel. */
  attribution: ReactNode;
}

/**
 * The four headline figures of the Red List, server-rendered text in full numbers (never
 * abbreviated), with the note that says what the counts cover. Everything derives from the shown red list payload.
 */
export function EndangeredSpeciesKeyFigures({
  data,
  notice,
  attribution,
}: EndangeredSpeciesKeyFiguresProps) {
  const figures = buildKeyFigures(data);
  const { publishedAt } = data.dataset;

  return (
    <section
      aria-labelledby={KEY_FIGURES_HEADING_ID}
      data-testid="endangered-species-key-figures"
      className={KEY_FIGURES_CLASS_NAME}
    >
      <h2 id={KEY_FIGURES_HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        Key figures
      </h2>
      {notice}
      <ul className="mt-4 grid sm:grid-cols-2 sm:gap-8">
        {figures.map(({ id, label, value, detail }) => (
          <li
            key={id}
            data-testid={`endangered-species-figure-${id}`}
            className="border-t border-line-divider py-6 first:border-t-0 first:pt-0 last:pb-0 sm:border-t-0 sm:py-0"
          >
            <p className="text-sm font-medium text-fg-secondary">{label}</p>
            <p className="mt-1 whitespace-nowrap text-3xl font-bold text-fg sm:text-4xl">{value}</p>
            <p className="mt-2 text-sm text-fg-body">{detail}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-fg-body" data-testid="endangered-species-release">
        Counts cover only the species the IUCN has assessed, a small share of all described species.
        Checklist published on <time dateTime={publishedAt}>{formatUtcDate(publishedAt)}</time>.
      </p>
      <div className="text-left">{attribution}</div>
    </section>
  );
}
