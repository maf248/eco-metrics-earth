import type { ReactNode } from 'react';

import { KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import { formatWhole } from '@/lib/formatNumber';
import {
  deriveGlobalLossFigure,
  deriveReferenceGlacierFigure,
  deriveSeaIceFigure,
  SEA_ICE_COMPARISON_WINDOW_YEARS,
  yearRange,
} from '@/lib/glacierMeltingKeyFigures';
import type { GlacierMeltingSections } from '@/lib/glacierMeltingStructuredData';
import { GLACIER_GT_PER_MM_SEA_LEVEL, ICE_TO_WATER_RATIO } from '@eco-metrics/shared';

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

/**
 * One figure. Below `lg` the figures stack, so a hairline between them keeps each one apart;
 * from `lg` up the three-column grid and its gap do that.
 */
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

interface GlacierKeyFiguresProps {
  /** The sections whose payload is shown; a missing section contributes no figure. */
  sections: GlacierMeltingSections;
}

/**
 * The three headline numbers of the page, each derived from its own section's payload and naming
 * its period, method and source: the ice the reference glaciers lost since 1970, the ice the
 * world's glaciers lost since 2000 and the change in Arctic summer sea ice. Numbers only, no
 * analogy. Server-rendered text, so it is indexable and readable without JavaScript.
 */
export function GlacierKeyFigures({ sections }: GlacierKeyFiguresProps) {
  const { globalMass, referenceGlaciers, seaIce } = sections;
  const figures: ReactNode[] = [];

  const reference = referenceGlaciers && deriveReferenceGlacierFigure(referenceGlaciers.data);
  if (referenceGlaciers && reference) {
    figures.push(
      <Figure
        key="reference"
        testId="glacier-key-figure-reference"
        label={`Ice thickness lost by reference glaciers since ${reference.referenceYear}`}
        value={`${formatWhole(reference.iceMetres)}\u00a0m`}
        note={`Annual mass balance added from ${reference.referenceYear + 1}; ice thickness is the water equivalent divided by ${ICE_TO_WATER_RATIO}, the density of ice relative to water.`}
        source={referenceGlaciers.meta.source.provider}
      >
        <p>
          {formatWhole(reference.waterMetres)}&nbsp;m of water equivalent (m&nbsp;w.e.),{' '}
          {yearRange(reference.referenceYear, reference.endYear)}, average of the WGMS reference
          glaciers ({formatWhole(reference.glaciers)} in {reference.endYear})
        </p>
        <p>
          The biggest loss in one year was {reference.record.year} ({reference.record.text}
          &nbsp;m&nbsp;w.e.)
        </p>
      </Figure>,
    );
  }

  const loss = globalMass && deriveGlobalLossFigure(globalMass.data);
  if (globalMass && loss) {
    const { halves } = loss;
    figures.push(
      <Figure
        key="global"
        testId="glacier-key-figure-global"
        label={`Ice lost by the world’s glaciers, ${yearRange(loss.startYear, loss.endYear)}`}
        value={`${formatWhole(loss.gigatonnes)}\u00a0Gt`}
        note={`Sum of the annual estimates; sea level rise is the mass divided by ${GLACIER_GT_PER_MM_SEA_LEVEL} Gt per millimetre.`}
        source={`GlaMBIE, published by ${globalMass.meta.source.provider}`}
      >
        <p>
          Equal to {formatWhole(loss.seaLevelMillimetres)}&nbsp;mm of sea level rise (
          {GLACIER_GT_PER_MM_SEA_LEVEL}&nbsp;Gt is 1&nbsp;mm)
        </p>
        {halves && (
          <p>
            {formatWhole(halves.first.gigatonnesPerYear)}&nbsp;Gt a year in{' '}
            {yearRange(halves.first.startYear, halves.first.endYear)} and{' '}
            {formatWhole(halves.second.gigatonnesPerYear)}&nbsp;Gt a year in{' '}
            {yearRange(halves.second.startYear, halves.second.endYear)}
          </p>
        )}
      </Figure>,
    );
  }

  const ice = seaIce && deriveSeaIceFigure(seaIce.data);
  if (seaIce && ice) {
    const { unit } = seaIce.data;
    figures.push(
      <Figure
        key="sea-ice"
        testId="glacier-key-figure-sea-ice"
        label={`Arctic summer sea ice compared with ${yearRange(ice.firstWindow.startYear, ice.firstWindow.endYear)}`}
        value={ice.percentText}
        note={`Each period is the average of ${SEA_ICE_COMPARISON_WINDOW_YEARS} Septembers, each the average of its daily extents.`}
        source={seaIce.meta.source.provider}
      >
        <p>
          September average extent: {ice.firstMean}&nbsp;{unit} in{' '}
          {yearRange(ice.firstWindow.startYear, ice.firstWindow.endYear)} and {ice.latestMean} in{' '}
          {yearRange(ice.latestWindow.startYear, ice.latestWindow.endYear)}
        </p>
      </Figure>,
    );
  }

  if (figures.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Key figures"
      data-testid="glacier-key-figures"
      className={KEY_FIGURES_CLASS_NAME}
    >
      <ul className="grid lg:grid-cols-3 lg:gap-8">{figures}</ul>
    </section>
  );
}
