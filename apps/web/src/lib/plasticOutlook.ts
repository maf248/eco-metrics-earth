import { formatOneDecimal, formatTwoDecimals, formatWhole } from '@/lib/formatNumber';
import type { PlasticOutlookData, PlasticScenario } from '@eco-metrics/shared';

export type PlasticOutlookMetric = 'waste' | 'leakage' | 'oceanStock';

export const PLASTIC_OUTLOOK_METRICS: {
  value: PlasticOutlookMetric;
  label: string;
  /** Chart and table wording. */
  title: string;
}[] = [
  { value: 'waste', label: 'Waste', title: 'Plastic waste' },
  { value: 'leakage', label: 'Leaked to nature', title: 'Plastic leaked to nature' },
  { value: 'oceanStock', label: 'In the ocean', title: 'Plastic accumulated in the ocean' },
];

export const PLASTIC_OUTLOOK_DEFAULT_METRIC: PlasticOutlookMetric = 'leakage';

export function metricTitle(metric: PlasticOutlookMetric): string {
  return PLASTIC_OUTLOOK_METRICS.find(({ value }) => value === metric)?.title ?? metric;
}

/** The first of the years of the table is the start, then every fifth year to the end. */
export function outlookTableYears({ startYear, endYear }: PlasticOutlookData): number[] {
  const years = [startYear];
  for (let year = Math.ceil((startYear + 1) / 5) * 5; year <= endYear; year += 5) {
    years.push(year);
  }
  return years;
}

function lastOf(values: readonly number[]): number {
  return values[values.length - 1];
}

/** `In 2060: Baseline 44.2 Mt, Regional Action 20.1 Mt and Global Ambition 6.4 Mt.` */
export function buildOutlookSentence(
  data: PlasticOutlookData,
  metric: PlasticOutlookMetric,
): string {
  const parts = data.scenarios.map(
    (scenario) => `${scenario.name} ${formatOneDecimal(lastOf(scenario[metric]))}\u00a0Mt`,
  );
  const list = `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `${metricTitle(metric)} in ${data.endYear}: ${list}.`;
}

export interface UseGrowth {
  from: string;
  to: string;
  /** One decimal: `2.7`. */
  factor: string;
  startYear: number;
  endYear: number;
}

/** The growth of plastics use in the Baseline over the whole outlook. */
export function deriveUseGrowth(data: PlasticOutlookData): UseGrowth | undefined {
  const baseline: PlasticScenario | undefined = data.scenarios[0];
  if (!baseline || baseline.use.length === 0 || baseline.use[0] <= 0) {
    return undefined;
  }
  return {
    from: formatWhole(baseline.use[0]),
    to: formatWhole(lastOf(baseline.use)),
    factor: formatOneDecimal(lastOf(baseline.use) / baseline.use[0]),
    startYear: data.startYear,
    endYear: data.endYear,
  };
}

const GAP_FORMAT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/**
 * How far the policy scenarios' starting leakage is from the Baseline's, as text computed from the
 * payload (|policy − baseline| / baseline): "0.09%", or "less than 0.01%" for a gap that small.
 */
export function formatStartingGap({ baseline, policy }: { baseline: number; policy: number }) {
  if (baseline === 0) {
    return undefined;
  }
  const percent = (Math.abs(policy - baseline) / Math.abs(baseline)) * 100;
  if (percent === 0) {
    return '0%';
  }
  return percent < 0.01 ? 'less than 0.01%' : `${GAP_FORMAT.format(percent)}%`;
}

/**
 * The note on the 2019 leakage of the scenarios after the Baseline, read from the payload: where
 * each policy scenario starts (both values when they differ at two decimals) and how far that is
 * from the Baseline. `undefined` without a Baseline and at least one policy scenario.
 */
export function buildStartingLeakageNote(data: PlasticOutlookData): string | undefined {
  const [baseline, ...policies] = data.scenarios;
  if (!baseline || policies.length === 0) {
    return undefined;
  }
  const baselineStart = baseline.leakage[0];
  const starts = policies.map((scenario) => scenario.leakage[0]);
  const texts = [...new Set(starts.map(formatTwoDecimals))];
  const farthest = starts.reduce((far, value) =>
    Math.abs(value - baselineStart) > Math.abs(far - baselineStart) ? value : far,
  );
  const gap = formatStartingGap({ baseline: baselineStart, policy: farthest });
  if (!gap) {
    return undefined;
  }
  const where =
    texts.length === 1
      ? `Both policy scenarios start from ${texts[0]}\u00a0Mt`
      : `The policy scenarios start from ${texts.join('\u00a0Mt and ')}\u00a0Mt`;
  return `${where} in ${data.startYear}, which differs from the Baseline (${formatTwoDecimals(baselineStart)}\u00a0Mt) by ${gap}, a model artifact.`;
}
