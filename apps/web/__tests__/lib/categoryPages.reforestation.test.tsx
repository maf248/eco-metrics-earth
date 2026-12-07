import { render, screen } from '@testing-library/react';

import { CATEGORY_PAGES, getCategoryLastModified } from '@/lib/categoryPages';
import { CATEGORY_SKELETONS } from '@/lib/categorySkeletons';
import { LIVE_CATEGORY_SUMMARIES } from '@/lib/liveCategories';
import {
  getForestComposition,
  getForestExpansion,
  getMangroves,
  getRestoration,
} from '@/lib/reforestation';
import { reportSectionFailure } from '@/lib/sectionFailureReporter';

import {
  COMPOSITION,
  COMPOSITION_META,
  EXPANSION,
  EXPANSION_META,
  MANGROVES,
  MANGROVES_META,
  RESTORATION,
  RESTORATION_META,
} from '../fixtures/reforestation';

jest.mock('@/lib/reforestation', () => ({
  ...jest.requireActual('@/lib/reforestation'),
  getForestComposition: jest.fn(),
  getForestExpansion: jest.fn(),
  getRestoration: jest.fn(),
  getMangroves: jest.fn(),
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
jest.mock('@/components/charts/RenderWhenVisible', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock('next/cache', () => ({ cacheLife: jest.fn() }));
jest.mock('@/lib/sectionFailureReporter', () => ({ reportSectionFailure: jest.fn() }));

const NOW = new Date('2026-12-06T12:00:00.000Z');
const ok = <T,>(data: T, meta: typeof COMPOSITION_META) => ({
  kind: 'ok' as const,
  payload: { data, meta },
});
const stale = (meta: typeof COMPOSITION_META, fetchedAt: string) => ({
  ...meta,
  stale: true,
  fetchedAt,
});

function definition() {
  const entry = CATEGORY_PAGES.reforestation;
  if (!entry) throw new Error('missing entry');
  return entry;
}

describe('CATEGORY_PAGES reforestation entry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: NOW });
    jest.mocked(getForestComposition).mockResolvedValue(ok(COMPOSITION, COMPOSITION_META));
    jest.mocked(getForestExpansion).mockResolvedValue(ok(EXPANSION, EXPANSION_META));
    jest.mocked(getRestoration).mockResolvedValue(ok(RESTORATION, RESTORATION_META));
    jest.mocked(getMangroves).mockResolvedValue(ok(MANGROVES, MANGROVES_META));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should be registered with a skeleton and a home summary', () => {
    expect(CATEGORY_PAGES.reforestation).toBeDefined();
    expect(CATEGORY_SKELETONS.reforestation).toBeDefined();
    expect(LIVE_CATEGORY_SUMMARIES.reforestation).toBeDefined();
  });

  it('should load the four sections concurrently, each with its own state', async () => {
    const states = (await definition().load()) as Record<string, { kind: string }>;

    expect(Object.keys(states).sort()).toEqual([
      'composition',
      'expansion',
      'mangroves',
      'restoration',
    ]);
    expect(Object.values(states).every(({ kind }) => kind === 'fresh')).toBe(true);
  });

  it('should show a provider outage in its own section only', async () => {
    jest.mocked(getForestComposition).mockResolvedValue({ kind: 'provider-unavailable' });

    const states = (await definition().load()) as Record<string, { kind: string }>;

    expect(states.composition.kind).toBe('unavailable');
    expect(states.expansion.kind).toBe('fresh');
    expect(definition().isDegraded?.(states)).toBe(true);
  });

  it('should keep a 90 day old FAOSTAT snapshot under the stale notice', async () => {
    jest
      .mocked(getForestComposition)
      .mockResolvedValue(
        ok(COMPOSITION, stale(COMPOSITION_META, '2026-09-07T00:00:00.000Z') as never),
      );

    const states = (await definition().load()) as Record<string, { kind: string }>;

    expect(states.composition.kind).toBe('stale-notice');
  });

  it('should keep a snapshot of 30 days silent and hide one older than 400 days', async () => {
    jest
      .mocked(getForestExpansion)
      .mockResolvedValue(ok(EXPANSION, stale(EXPANSION_META, '2026-11-06T00:00:00.000Z') as never));
    let states = (await definition().load()) as Record<string, { kind: string }>;
    expect(states.expansion.kind).toBe('fresh');

    jest
      .mocked(getForestExpansion)
      .mockResolvedValue(ok(EXPANSION, stale(EXPANSION_META, '2025-10-01T00:00:00.000Z') as never));
    states = (await definition().load()) as Record<string, { kind: string }>;
    expect(states.expansion.kind).toBe('unavailable');
  });

  it('should leave a failed section failed and report it', async () => {
    jest.mocked(getForestExpansion).mockRejectedValue(new Error('BFF down'));

    const states = (await definition().load()) as Record<string, { kind: string }>;

    expect(states.expansion).toEqual({ kind: 'failed' });
    expect(reportSectionFailure).toHaveBeenCalledWith('expansion', expect.any(Error));
  });

  it('should throw when every read fails', async () => {
    for (const read of [getForestComposition, getForestExpansion, getRestoration, getMangroves]) {
      jest.mocked(read).mockRejectedValue(new Error('BFF down'));
    }

    await expect(definition().load()).rejects.toThrow('BFF down');
  });

  it('should render the page content inside the centered container', async () => {
    const entry = definition();

    const { container } = render(<entry.Content data={await entry.load()} />);

    expect(container.firstElementChild).toHaveClass('mt-8', 'w-full', 'flex', 'justify-center');
    expect(screen.getByRole('heading', { name: 'Planted vs natural' })).toBeInTheDocument();
  });

  it('should take the latest section date as the last modified date', async () => {
    jest.mocked(getForestComposition).mockResolvedValue(
      ok(COMPOSITION, {
        ...COMPOSITION_META,
        source: { ...COMPOSITION_META.source, lastUpdated: '2026-10-02' },
      }),
    );
    jest.mocked(getForestExpansion).mockResolvedValue(
      ok(EXPANSION, {
        ...EXPANSION_META,
        source: { ...EXPANSION_META.source, lastUpdated: '2026-08-12' },
      }),
    );
    jest.mocked(getRestoration).mockResolvedValue(
      ok(RESTORATION, {
        ...RESTORATION_META,
        source: { ...RESTORATION_META.source, lastUpdated: '2025-12-31' },
      }),
    );
    jest.mocked(getMangroves).mockResolvedValue(
      ok(MANGROVES, {
        ...MANGROVES_META,
        source: { ...MANGROVES_META.source, lastUpdated: '2025-12-31' },
      }),
    );

    await expect(getCategoryLastModified('reforestation')).resolves.toEqual(new Date('2026-10-02'));
  });
});
