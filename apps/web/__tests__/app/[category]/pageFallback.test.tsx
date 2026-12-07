import CategoryPage, { generateStaticParams } from '@/app/[category]/page';
import { getCo2Emissions } from '@/lib/co2Emissions';
import { getForestArea } from '@/lib/deforestation';
import { PRERENDER_FALLBACK_SLUG } from '@/lib/prerenderFallback';
import { getWasteRecycling } from '@/lib/wasteRecycling';
import { ECO_CATEGORIES } from '@eco-metrics/shared';

jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }));
jest.mock('@/lib/wasteRecycling', () => ({ getWasteRecycling: jest.fn() }));
jest.mock('@/lib/co2Emissions', () => ({ getCo2Emissions: jest.fn() }));
jest.mock('@/lib/deforestation', () => ({
  getForestArea: jest.fn(),
  getTreeCoverLoss: jest.fn(),
}));
jest.mock('next/cache', () => ({ cacheLife: jest.fn() }));
jest.mock('next/navigation', () => ({ notFound: jest.fn() }));

// The real registry: every category has live data, so no placeholder is left.
describe('generateStaticParams with no placeholder category', () => {
  it('should return only the fallback slug when every category has a registry entry', async () => {
    expect(await generateStaticParams()).toEqual([{ category: PRERENDER_FALLBACK_SLUG }]);
    expect(PRERENDER_FALLBACK_SLUG).toBe('__fallback__');
    expect(Object.values(ECO_CATEGORIES)).not.toContain(PRERENDER_FALLBACK_SLUG);
  });

  it('should answer the fallback slug with notFound() and make no data request', async () => {
    const { notFound } = jest.requireMock('next/navigation') as { notFound: jest.Mock };
    notFound.mockClear();
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await CategoryPage({ params: Promise.resolve({ category: PRERENDER_FALLBACK_SLUG }) });

    expect(notFound).toHaveBeenCalled();
    expect(getWasteRecycling).not.toHaveBeenCalled();
    expect(getCo2Emissions).not.toHaveBeenCalled();
    expect(getForestArea).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('should never be empty, because the route needs one param to pre-render without the BFF', async () => {
    expect((await generateStaticParams()).length).toBeGreaterThan(0);
  });
});
