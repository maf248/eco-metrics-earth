import { SegmentedText } from '@/components/SegmentedText';
import { KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import { buildWildfiresKeyFigures } from '@/lib/wildfiresKeyFigures';
import type { BurnedAreaData } from '@eco-metrics/shared';

interface WildfiresKeyFiguresProps {
  data: BurnedAreaData;
}

/**
 * Server-rendered headline of the page. Plain text, so it is indexable and readable without
 * JavaScript; nothing is rendered when the World lacks its last value.
 */
export function WildfiresKeyFigures({ data }: Readonly<WildfiresKeyFiguresProps>) {
  const figures = buildWildfiresKeyFigures(data);
  if (!figures) {
    return null;
  }

  return (
    <div data-testid="wildfires-key-figures" className={`${KEY_FIGURES_CLASS_NAME} text-fg-body`}>
      <p className="text-balance text-xl leading-relaxed sm:text-2xl">
        <SegmentedText segments={figures.latest} />
      </p>
      <p className="mt-2 text-balance text-lg leading-relaxed sm:text-xl">
        <SegmentedText segments={figures.highest} />
      </p>
    </div>
  );
}
