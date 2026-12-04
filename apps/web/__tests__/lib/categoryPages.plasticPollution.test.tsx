import { render, screen, within } from '@testing-library/react';

import { CATEGORY_PAGES } from '@/lib/categoryPages';
import { CATEGORY_SKELETONS } from '@/lib/categorySkeletons';
import {
  getPlasticCountries,
  getPlasticLeakage,
  getPlasticOutlook,
  getPlasticsUse,
  getPlasticWaste,
} from '@/lib/plasticPollution';
import { reportSectionFailure } from '@/lib/sectionFailureReporter';

import {
  COUNTRIES,
  COUNTRIES_META,
  LEAKAGE,
  LEAKAGE_META,
  OUTLOOK,
  OUTLOOK_META,
  PLASTICS_USE,
  PLASTICS_USE_META,
  WASTE,
  WASTE_META,
} from '../fixtures/plasticPollution';

jest.mock('@/lib/plasticPollution', () => ({
  ...jest.requireActual('@/lib/plasticPollution'),
  getPlasticsUse: jest.fn(),
  getPlasticWaste: jest.fn(),
  getPlasticLeakage: jest.fn(),
  getPlasticCountries: jest.fn(),
  getPlasticOutlook: jest.fn(),
}));
jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="chart-stub" />,
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="chart-stub" />,
}));
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: () => <div data-testid="map-stub" />,
}));
jest.mock('@/components/charts/RenderWhenVisible', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock('next/cache', () => ({ cacheLife: jest.fn() }));
jest.mock('@/lib/sectionFailureReporter', () => ({ reportSectionFailure: jest.fn() }));

const NOW = new Date('2026-12-04T12:00:00.000Z');
const ok = <T,>(data: T, meta: typeof WASTE_META) => ({
  kind: 'ok' as const,
  payload: { data, meta },
});
const loaders = [
  getPlasticsUse,
  getPlasticWaste,
  getPlasticLeakage,
  getPlasticCountries,
  getPlasticOutlook,
];

function definition() {
  const entry = CATEGORY_PAGES['plastic-pollution'];
  if (!entry) throw new Error('missing entry');
  return entry;
}

describe('CATEGORY_PAGES plastic-pollution entry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: NOW });
    jest.mocked(getPlasticsUse).mockResolvedValue(ok(PLASTICS_USE, PLASTICS_USE_META));
    jest.mocked(getPlasticWaste).mockResolvedValue(ok(WASTE, WASTE_META));
    jest.mocked(getPlasticLeakage).mockResolvedValue(ok(LEAKAGE, LEAKAGE_META));
    jest.mocked(getPlasticCountries).mockResolvedValue(ok(COUNTRIES, COUNTRIES_META));
    jest.mocked(getPlasticOutlook).mockResolvedValue(ok(OUTLOOK, OUTLOOK_META));
  });

  afterEach(() => jest.useRealTimers());

  async function renderPage() {
    const entry = definition();
    const states = await entry.load();
    const { Content } = entry;
    return { entry, states, ...render(<Content data={states} />) };
  }

  it('should read the five sections once each, all started before any resolves', async () => {
    const releases: (() => void)[] = [];
    const slow = <T,>(data: T, meta: typeof WASTE_META) =>
      new Promise<ReturnType<typeof ok<T>>>((resolve) => {
        releases.push(() => resolve(ok(data, meta)));
      });
    jest.mocked(getPlasticsUse).mockReturnValue(slow(PLASTICS_USE, PLASTICS_USE_META));
    jest.mocked(getPlasticWaste).mockReturnValue(slow(WASTE, WASTE_META));
    jest.mocked(getPlasticLeakage).mockReturnValue(slow(LEAKAGE, LEAKAGE_META));
    jest.mocked(getPlasticCountries).mockReturnValue(slow(COUNTRIES, COUNTRIES_META));
    jest.mocked(getPlasticOutlook).mockReturnValue(slow(OUTLOOK, OUTLOOK_META));

    const loading = definition().load();
    await Promise.resolve();

    loaders.forEach((loader) => expect(loader).toHaveBeenCalledTimes(1));
    releases.forEach((release) => release());
    await loading;
  });

  it('should render the complete page, with the first chart and no degraded state', async () => {
    const { container, entry, states } = await renderPage();

    expect(container.firstElementChild).toHaveClass('mt-8', 'w-full', 'flex', 'justify-center');
    expect(screen.getByTestId('plastic-intro')).toBeInTheDocument();
    expect(screen.queryByTestId('stale-data-notice')).not.toBeInTheDocument();
    expect(screen.queryByTestId('data-unavailable')).not.toBeInTheDocument();
    expect(entry.isDegraded?.(states)).toBe(false);
  });

  it('should show the unavailable state under the countries heading and keep the other four', async () => {
    jest.mocked(getPlasticCountries).mockResolvedValue({ kind: 'provider-unavailable' });

    const { entry, states } = await renderPage();

    const countries = screen.getByRole('region', { name: 'Plastic pollution by country' });
    expect(within(countries).getByTestId('data-unavailable')).toHaveTextContent(
      'Our World in Data',
    );
    expect(screen.getAllByTestId('data-unavailable')).toHaveLength(1);
    for (const name of [
      'Plastics use',
      'What happens to plastic waste',
      'Plastic leakage into nature and the ocean',
      'Plastic pollution outlook to 2060',
    ]) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument();
    }
    expect(entry.isDegraded?.(states)).toBe(true);
  });

  it('should render no outlook card, and report it, when only that read fails', async () => {
    jest.mocked(getPlasticOutlook).mockRejectedValue(new Error('BFF down'));

    await renderPage();

    expect(screen.queryByRole('heading', { name: 'Plastic pollution outlook to 2060' })).toBeNull();
    expect(screen.getByRole('region', { name: 'Plastics use' })).toBeInTheDocument();
    expect(reportSectionFailure).toHaveBeenCalledWith('outlook', new Error('BFF down'));
  });

  it('should throw, so nothing is cached, when every read fails', async () => {
    loaders.forEach((loader) => jest.mocked(loader).mockRejectedValue(new Error('all down')));

    await expect(definition().load()).rejects.toThrow('all down');
  });

  it('should date the page by the latest section: 2026-01-14 over 2024-07-26', async () => {
    const meta = (lastUpdated: string, base: typeof WASTE_META) => ({
      ...base,
      source: { ...base.source, lastUpdated },
    });
    jest.mocked(getPlasticWaste).mockResolvedValue(ok(WASTE, meta('2024-07-26', WASTE_META)));
    jest
      .mocked(getPlasticCountries)
      .mockResolvedValue(ok(COUNTRIES, meta('2026-01-14', COUNTRIES_META)));

    const { entry, states } = await renderPage();

    expect(entry.lastModified?.(states)).toBe('2026-01-14');
  });

  it('should keep the registry and the skeleton on the same keys, with plastic-pollution', () => {
    expect(Object.keys(CATEGORY_SKELETONS).sort()).toEqual(Object.keys(CATEGORY_PAGES).sort());
    expect(Object.keys(CATEGORY_PAGES)).toContain('plastic-pollution');
  });
});
