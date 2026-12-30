import { render, screen } from '@testing-library/react';

import { CATEGORY_PAGES, getCategoryLastModified } from '@/lib/categoryPages';
import { CATEGORY_SKELETONS } from '@/lib/categorySkeletons';
import { LIVE_CATEGORY_SUMMARIES } from '@/lib/liveCategories';
import { reportSectionFailure } from '@/lib/sectionFailureReporter';
import {
  getBurnedArea,
  getBurnedAreaToDate,
  getBurnedLandCover,
  getWildfireEmissions,
} from '@/lib/wildfires';

import {
  BURNED_AREA_FIXTURE,
  EMISSIONS_FIXTURE,
  LAND_COVER_FIXTURE,
  WILDFIRES_META as meta,
  YEAR_TO_DATE_FIXTURE,
} from '../fixtures/wildfires';

jest.mock('@/lib/wildfires', () => ({
  getBurnedArea: jest.fn(),
  getBurnedAreaToDate: jest.fn(),
  getBurnedLandCover: jest.fn(),
  getWildfireEmissions: jest.fn(),
}));
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: () => <div data-testid="map-stub" />,
}));
jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="chart-stub" />,
}));
jest.mock('next/cache', () => ({ cacheLife: jest.fn() }));
jest.mock('@/lib/sectionFailureReporter', () => ({ reportSectionFailure: jest.fn() }));

const ok = <T,>(data: T) => ({ kind: 'ok' as const, payload: { data, meta } });

function definition() {
  const entry = CATEGORY_PAGES.wildfires;
  if (!entry) throw new Error('missing entry');
  return entry;
}

describe('CATEGORY_PAGES wildfires entry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date('2026-12-30T23:00:00.000Z') });
    jest.mocked(getBurnedArea).mockResolvedValue(ok(BURNED_AREA_FIXTURE));
    jest.mocked(getBurnedAreaToDate).mockResolvedValue(ok(YEAR_TO_DATE_FIXTURE));
    jest.mocked(getBurnedLandCover).mockResolvedValue(ok(LAND_COVER_FIXTURE));
    jest.mocked(getWildfireEmissions).mockResolvedValue(ok(EMISSIONS_FIXTURE));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should be registered with a skeleton and a home summary', () => {
    expect(CATEGORY_SKELETONS.wildfires).toBeDefined();
    expect(LIVE_CATEGORY_SUMMARIES.wildfires?.length).toBeLessThanOrEqual(120);
  });

  it('should load the four sections and render them', async () => {
    const { load, Content } = definition();
    const states = (await load()) as Record<string, { kind: string }>;

    expect(Object.keys(states)).toEqual(['burnedArea', 'yearToDate', 'landCover', 'emissions']);
    expect(Object.values(states).every(({ kind }) => kind === 'fresh')).toBe(true);
    render(<Content data={states} />);
    expect(screen.getByTestId('wildfires-key-figures')).toBeInTheDocument();
  });

  it('should show an outage in its own section and leave out a failed read', async () => {
    jest.mocked(getBurnedAreaToDate).mockResolvedValue({ kind: 'provider-unavailable' });
    jest.mocked(getWildfireEmissions).mockRejectedValue(new Error('timeout'));

    const states = (await definition().load()) as Record<string, { kind: string }>;

    expect(states.burnedArea.kind).toBe('fresh');
    expect(states.yearToDate.kind).toBe('unavailable');
    expect(states.emissions.kind).toBe('failed');
    expect(reportSectionFailure).toHaveBeenCalled();
  });

  it('should date the page with its data', async () => {
    const lastModified = await getCategoryLastModified('wildfires');

    expect(lastModified && new Date(lastModified).toISOString()).toBe(meta.source.lastUpdated);
  });
});
