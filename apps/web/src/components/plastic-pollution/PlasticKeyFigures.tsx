import type { ReactNode } from 'react';

import { KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import {
  deriveLeakageFigure,
  deriveOceanStockFigure,
  deriveRecycledFigure,
} from '@/lib/plasticPollutionKeyFigures';
import type { PlasticPollutionSections } from '@/lib/plasticPollutionStructuredData';

interface FigureProps {
  testId: string;
  label: string;
  value: ReactNode;
  /** One or two short lines under the value: what, when and against what. */
  children: ReactNode;
  /** One line on how the figure is calculated. */
  note: string;
  source: string;
}

/** One figure; below `lg` a hairline keeps stacked figures apart. */
function Figure({ testId, label, value, children, note, source }: FigureProps) {
  return (
    <li
      data-testid={testId}
      className="border-t border-line-divider py-6 first:border-t-0 first:pt-0 last:pb-0 lg:border-t-0 lg:py-0"
    >
      <p className="text-sm font-medium text-fg-secondary">{label}</p>
      <p className="mt-1 whitespace-nowrap text-3xl font-bold text-fg sm:text-4xl">{value}</p>
      <div className="mt-2 space-y-1 text-sm text-fg-body">{children}</div>
      <p className="mt-2 text-xs text-fg-muted">{note}</p>
      <p className="mt-2 text-xs text-fg-muted">Source: {source}</p>
    </li>
  );
}

interface PlasticKeyFiguresProps {
  /** The sections whose payload is shown; a missing section contributes no figure. */
  sections: PlasticPollutionSections;
}

/**
 * The three headline numbers of the page, each from its own section's payload, with its year,
 * its method and its source: the share of plastic waste that is recycled, the plastic that leaks
 * to nature each year and the plastic already in the ocean. Numbers only, server-rendered.
 */
export function PlasticKeyFigures({ sections }: Readonly<PlasticKeyFiguresProps>) {
  const { waste, leakage } = sections;
  const figures: ReactNode[] = [];

  if (waste) {
    const recycled = deriveRecycledFigure(waste.data);
    if (recycled) {
      figures.push(
        <Figure
          key="recycled"
          testId="plastic-key-figure-recycled"
          label={recycled.label}
          value={recycled.value}
          note="The OECD’s estimate. It is the share that is recycled, not the share that is collected for recycling."
          source={waste.meta.source.provider}
        >
          <p>{recycled.amount}</p>
          <p>{recycled.first}</p>
        </Figure>,
      );
    }
  }

  if (leakage) {
    const leaked = deriveLeakageFigure(leakage.data);
    if (leaked) {
      figures.push(
        <Figure
          key="leaked"
          testId="plastic-key-figure-leaked"
          label={`Plastic leaked to nature each year, ${leaked.year}`}
          value={`${leaked.value}\u00a0Mt`}
          note="Modelled by the OECD: mismanaged and littered waste plus microplastic sources. It does not count plastic burned in the open."
          source={leakage.meta.source.provider}
        >
          <p>{leaked.parts}</p>
          <p>{leaked.aquatic}</p>
        </Figure>,
      );
    }

    const stock = deriveOceanStockFigure(leakage.data);
    if (stock) {
      figures.push(
        <Figure
          key="ocean"
          testId="plastic-key-figure-ocean"
          label={`Plastic already in the ocean, ${stock.year}`}
          value={`${stock.value}\u00a0Mt`}
          note={`The stock the OECD model has accumulated by ${stock.year}. Other estimates differ.`}
          source={leakage.meta.source.provider}
        >
          <p>{stock.rivers}</p>
          <p>{stock.flow}</p>
        </Figure>,
      );
    }
  }

  if (figures.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Key figures"
      data-testid="plastic-key-figures"
      className={KEY_FIGURES_CLASS_NAME}
    >
      <ul className="grid lg:grid-cols-3 lg:gap-8">{figures}</ul>
    </section>
  );
}
