import { OriginCredit } from '@/components/OriginCredit';
import { formatWhole } from '@/lib/formatNumber';
import type { TreeCount } from '@eco-metrics/shared';

interface TreesClosingLineProps {
  trees: TreeCount;
}

/** The closing sentence of the page: the cited global tree count, with its credit. */
export function TreesClosingLine({ trees }: Readonly<TreesClosingLineProps>) {
  const trillions = (trees.trees / 1_000_000_000_000).toFixed(2);

  return (
    <div className="mt-8 text-center" data-testid="trees-closing-line">
      <p className="text-lg text-fg">
        There are about {trillions} trillion trees on Earth, {formatWhole(trees.perPerson)} per
        person, and their number has fallen by about {formatWhole(trees.declinePercent)}% since the
        start of human civilization.
      </p>
      <p className="mt-2 text-xs text-fg-muted">
        <OriginCredit origin={trees.origin} testId="trees-closing-line-credit" />
      </p>
    </div>
  );
}
