import { SegmentedText } from '@/components/SegmentedText';
import { PM25_EXPLANATION } from '@/lib/airPollution';
import { guidelineSentence, lifeLostSentence, sincePeakSentence } from '@/lib/airQualityFigures';
import { KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import type { LifeExpectancyData, Pm25Data, Pm25ExposureData } from '@eco-metrics/shared';

interface AirQualityKeyFiguresProps {
  pm25?: Pm25Data;
  lifeExpectancy?: LifeExpectancyData;
  exposure?: Pm25ExposureData;
}

/**
 * Server-rendered headline of the page, derived from the same payloads as its charts. A missing
 * payload or value drops its sentence, and nothing is rendered without any.
 */
export function AirQualityKeyFigures({
  pm25,
  lifeExpectancy,
  exposure,
}: Readonly<AirQualityKeyFiguresProps>) {
  const lead = lifeExpectancy && lifeLostSentence(lifeExpectancy);
  const details = pm25
    ? [guidelineSentence(pm25, exposure), sincePeakSentence(pm25)].filter(
        (sentence) => sentence !== undefined,
      )
    : [];
  if (!lead && details.length === 0) {
    return null;
  }

  return (
    <div data-testid="air-quality-key-figures" className={KEY_FIGURES_CLASS_NAME}>
      {lead ? (
        <p className="text-balance text-xl leading-relaxed text-fg-body sm:text-2xl">
          <SegmentedText segments={lead} />
        </p>
      ) : null}
      {details.map((segments) => (
        <p
          key={segments[0].text}
          className="mt-2 text-balance text-lg leading-relaxed text-fg-body first:mt-0 sm:text-xl"
        >
          <SegmentedText segments={segments} />
        </p>
      ))}
      <p className="mt-3 text-balance text-sm text-fg-secondary">{PM25_EXPLANATION}</p>
    </div>
  );
}
