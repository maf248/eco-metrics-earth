import { formatWhole } from '@/lib/formatNumber';

interface PledgeProgressProps {
  /** Restoration documented, in million hectares. */
  documented: number;
  /** Restoration pledged, in million hectares. */
  pledged: number;
  /** The documented share of the pledged area, 0 to 1, from the payload. */
  share: number;
  /** The Bonn Challenge target, in million hectares, and its year. */
  target: { millionHectares: number; year: number };
}

const NBSP = '\u00a0';

/**
 * A progress meter of the documented restoration area against the area pledged, with a marker at
 * the Bonn Challenge target. The same numbers and the marker are also plain text, so nothing
 * depends on the drawing. It never animates: no transition on the fill.
 */
export function PledgeProgress({
  documented,
  pledged,
  share,
  target,
}: Readonly<PledgeProgressProps>) {
  const percent = Math.round(share * 100);
  const fill = Math.min(100, (documented / pledged) * 100);
  const marker = Math.min(100, (target.millionHectares / pledged) * 100);
  const valueText = `${formatWhole(documented)} million hectares documented of about ${formatWhole(pledged)} million pledged (${percent}%)`;
  const targetText = `Bonn Challenge target: ${formatWhole(target.millionHectares)}${NBSP}million hectares by ${target.year}`;

  return (
    <div data-testid="pledge-progress" className="mt-4">
      <p className="text-sm font-medium text-fg">{valueText}</p>
      <div
        role="meter"
        aria-label="Restoration documented against pledged"
        aria-valuemin={0}
        aria-valuemax={pledged}
        aria-valuenow={documented}
        aria-valuetext={valueText}
        className="relative mt-2 h-4 rounded-full bg-well"
      >
        <div
          data-testid="pledge-progress-fill"
          className="h-full rounded-full bg-accent-solid"
          style={{ width: `${fill}%` }}
        />
        <div
          data-testid="pledge-progress-marker"
          aria-hidden="true"
          className="absolute -top-1 h-6 w-0.5 bg-fg"
          style={{ left: `${marker}%` }}
        />
      </div>
      <p className="mt-2 text-sm text-fg-body" data-testid="pledge-progress-target">
        {targetText} (the vertical mark, at {Math.round(marker)}% of the bar).
      </p>
    </div>
  );
}
