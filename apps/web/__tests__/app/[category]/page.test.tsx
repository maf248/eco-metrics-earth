import { render, screen } from '@testing-library/react';

import CategoryPage, {
  generateMetadata,
  generateStaticParams,
  ensureStatic,
  instant,
  maxDuration,
} from '@/app/[category]/page';
import { CATEGORY_DESCRIPTIONS } from '@/lib/categoryMetadata';
import { getCo2Emissions } from '@/lib/co2Emissions';
import { getDataSources } from '@/lib/dataSources';
import { getForestArea, getTreeCoverLoss } from '@/lib/deforestation';
import { getEnergySources } from '@/lib/energySources';
import { getGlobalTemperature } from '@/lib/globalTemperature';
import { OG_IMAGE } from '@/lib/socialMetadata';
import { getWasteRecycling } from '@/lib/wasteRecycling';
import { getWaterFootprintProducts } from '@/lib/waterFootprint';
import { ECO_CATEGORIES } from '@eco-metrics/shared';

import { CO2_FIXTURE, CO2_META } from '../../fixtures/co2Emissions';
import { FOREST_PAYLOAD, TREE_COVER_LOSS_PAYLOAD } from '../../fixtures/deforestation';
import { ENERGY_FIXTURE, ENERGY_META } from '../../fixtures/energySources';
import { TEMPERATURE_FIXTURE, TEMPERATURE_META } from '../../fixtures/globalTemperature';
import { WASTE_FIXTURE, WASTE_META } from '../../fixtures/wasteRecycling';

jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }));
jest.mock('@/lib/waterFootprint', () => ({
  getWaterFootprintProducts: jest.fn().mockResolvedValue([
    {
      product: 'Apples',
      category: 'Food & Beverages',
      waterFootprintLiters: 180.1,
      unit: 'per kg',
      waterType: 'blue',
      source: 'Poore & Nemecek (2018), Science',
      sourceUrl: 'https://ourworldindata.org/grapher/water-withdrawals-per-kg-poore',
      methodology: 'Freshwater withdrawals per kg of final product.',
    },
  ]),
}));

jest.mock('@/lib/co2Emissions', () => ({
  getCo2Emissions: jest.fn(),
}));

jest.mock('@/lib/globalTemperature', () => ({
  getGlobalTemperature: jest.fn(),
}));

jest.mock('@/lib/energySources', () => ({
  getEnergySources: jest.fn(),
}));

jest.mock('@/lib/wasteRecycling', () => ({
  getWasteRecycling: jest.fn(),
}));

jest.mock('@/lib/deforestation', () => ({
  getForestArea: jest.fn(),
  getTreeCoverLoss: jest.fn(),
}));

jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-stub" />,
}));

jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: () => <div data-testid="map-stub" />,
}));

// ECharts is loaded lazily in the browser; the page test only needs the surrounding markup.
jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="chart-stub" />,
}));

jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="column-stub" />,
}));

jest.mock('@/components/charts/LazyPieEChart', () => ({
  LazyPieEChart: () => <div data-testid="pie-stub" />,
}));

jest.mock('@/lib/dataSources', () => ({ getDataSources: jest.fn() }));

beforeEach(() => {
  jest
    .mocked(getCo2Emissions)
    .mockResolvedValue({ kind: 'ok', payload: { data: CO2_FIXTURE, meta: CO2_META } });
  jest.mocked(getGlobalTemperature).mockResolvedValue({
    kind: 'ok',
    payload: { data: TEMPERATURE_FIXTURE, meta: TEMPERATURE_META },
  });
  jest
    .mocked(getEnergySources)
    .mockResolvedValue({ kind: 'ok', payload: { data: ENERGY_FIXTURE, meta: ENERGY_META } });
  jest.mocked(getWasteRecycling).mockResolvedValue({ data: WASTE_FIXTURE, meta: WASTE_META });
  jest.mocked(getForestArea).mockResolvedValue({ kind: 'ok', payload: FOREST_PAYLOAD });
  jest.mocked(getTreeCoverLoss).mockResolvedValue({ kind: 'ok', payload: TREE_COVER_LOSS_PAYLOAD });
});

jest.mock('next/cache', () => ({ cacheLife: jest.fn() }));

jest.mock('next/navigation', () => ({
  notFound: jest.fn(),
}));

describe('CategoryPage', () => {
  it('should declare the breadcrumb of a live category', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'energy-sources' }) });
    const { container } = render(element);
    const blocks = [...container.querySelectorAll('script[type="application/ld+json"]')].map(
      (script) => JSON.parse(script.textContent ?? '') as Record<string, unknown>,
    );

    expect(blocks.map((block) => block['@type'])).toEqual(['BreadcrumbList', 'Dataset']);
    expect(blocks[0].itemListElement).toEqual([
      expect.objectContaining({ name: 'Home', item: 'http://localhost:3000/' }),
      expect.objectContaining({
        name: 'Energy Sources',
        item: 'http://localhost:3000/energy-sources/',
      }),
    ]);
  });

  it.each(['co2-emissions', 'waste-recycling', 'deforestation'])(
    'should declare one breadcrumb on %s',
    async (category) => {
      const { container } = render(await CategoryPage({ params: Promise.resolve({ category }) }));

      expect(container.innerHTML.match(/"@type":"BreadcrumbList"/g)).toHaveLength(1);
    },
  );

  it('should declare no structured data on a placeholder', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    const { container } = render(element);

    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
  });

  it('should render an h1 heading', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    render(element);
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  });

  it('should display the correct title for reforestation', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    render(element);
    expect(screen.getByText('Reforestation')).toBeTruthy();
  });

  it('should display the correct title for co2-emissions', async () => {
    jest
      .mocked(getCo2Emissions)
      .mockResolvedValue({ kind: 'ok', payload: { data: CO2_FIXTURE, meta: CO2_META } });
    const element = await CategoryPage({ params: Promise.resolve({ category: 'co2-emissions' }) });
    render(element);
    expect(screen.getByText('CO2 Emissions')).toBeTruthy();
  });

  it('should display the correct title for reforestation', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    render(element);
    expect(screen.getByText('Reforestation')).toBeTruthy();
  });

  it('should display the correct title for global-temperature', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'global-temperature' }),
    });
    render(element);
    expect(screen.getByText('Global Temperature')).toBeTruthy();
  });

  it('should display the correct title for deforestation', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'deforestation' }),
    });
    render(element);
    expect(screen.getByRole('heading', { level: 1, name: 'Deforestation' })).toBeTruthy();
    expect(getForestArea).toHaveBeenCalled();
    expect(getTreeCoverLoss).toHaveBeenCalled();
  });

  it('should display the correct title for waste-recycling', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'waste-recycling' }),
    });
    render(element);
    expect(screen.getByRole('heading', { level: 1, name: 'Waste & Recycling' })).toBeTruthy();
  });

  it('should display the correct title for reforestation', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    render(element);
    expect(screen.getByText('Reforestation')).toBeTruthy();
  });

  it('should display the correct title for glacier-melting', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'glacier-melting' }),
    });
    render(element);
    expect(screen.getByText('Glacier Melting')).toBeTruthy();
  });

  it('should display the correct title for plastic-pollution', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'plastic-pollution' }),
    });
    render(element);
    expect(screen.getByText('Plastic Pollution')).toBeTruthy();
  });

  it('should display the correct title for energy-sources', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'energy-sources' }),
    });
    render(element);
    expect(screen.getByText('Energy Sources')).toBeTruthy();
  });

  it('should leave the <main> landmark to the root layout', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    const { container } = render(element);
    expect(container.querySelector('main')).toBeNull();
  });
});

describe('generateMetadata', () => {
  it('should return a title with the human-readable category name', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    expect(metadata.title).toBe('Reforestation');
  });

  it('should mark a placeholder category as noindex, follow', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.alternates?.canonical).toMatch(/\/reforestation\/$/);
  });

  it('should leave a category with live data indexable', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'co2-emissions' }),
    });
    expect(metadata.robots).toBeUndefined();
  });

  it('should return the description from the category map', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS['reforestation']);
    expect(metadata.openGraph?.description).toBe(CATEGORY_DESCRIPTIONS['reforestation']);
    expect(metadata.twitter?.description).toBe(CATEGORY_DESCRIPTIONS['reforestation']);
  });

  it('should return the keyword-bearing title and map description for water-footprint', async () => {
    jest.mocked(getWaterFootprintProducts).mockClear();
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'water-footprint' }),
    });
    expect(metadata.title).toBe('Water Footprint of Food & Products');
    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS['water-footprint']);
    expect(metadata.openGraph?.title).toBe('Water Footprint of Food & Products');
    expect(metadata.openGraph?.description).toBe(CATEGORY_DESCRIPTIONS['water-footprint']);
    expect(metadata.twitter?.title).toBe('Water Footprint of Food & Products');
    expect(metadata.twitter?.description).toBe(CATEGORY_DESCRIPTIONS['water-footprint']);
    expect(getWaterFootprintProducts).not.toHaveBeenCalled();
  });

  it.each([
    ['co2-emissions', 'CO2 Emissions by Country'],
    ['global-temperature', 'Global Temperature Anomalies by Country'],
    ['ocean-health', 'Ocean Temperature, Sea Level & pH Data'],
  ] as const)('should return the keyword-bearing title for %s', async (category, title) => {
    const metadata = await generateMetadata({ params: Promise.resolve({ category }) });
    expect(metadata.title).toBe(title);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.twitter?.title).toBe(title);
  });

  it('should describe the live ocean-health content, with a canonical URL and no noindex', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'ocean-health' }),
    });

    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS['ocean-health']);
    expect(metadata.description).not.toMatch(/coming soon/i);
    expect(metadata.openGraph?.description).toBe(CATEGORY_DESCRIPTIONS['ocean-health']);
    expect(metadata.twitter?.description).toBe(CATEGORY_DESCRIPTIONS['ocean-health']);
    expect(metadata.alternates?.canonical).toMatch(/\/ocean-health\/$/);
    expect(metadata.robots).toBeUndefined();
  });

  it('should return the correct title for waste-recycling', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'waste-recycling' }),
    });
    expect(metadata.title).toBe('Waste Generation & Recycling by Country');
    expect(metadata.openGraph?.title).toBe('Waste Generation & Recycling by Country');
    expect(metadata.twitter?.title).toBe('Waste Generation & Recycling by Country');
    expect(metadata.robots).toBeUndefined();
  });

  it('should give waste-recycling a canonical URL with trailing slash matching its Open Graph URL', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'waste-recycling' }),
    });
    const canonical = metadata.alternates?.canonical as string;

    expect(canonical).toMatch(/\/waste-recycling\/$/);
    expect(metadata.openGraph?.url).toBe(canonical);
    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS['waste-recycling']);
  });

  it('should generate metadata for all ECO_CATEGORY slugs without throwing', async () => {
    for (const slug of Object.values(ECO_CATEGORIES)) {
      const metadata = await generateMetadata({
        params: Promise.resolve({ category: slug }),
      });
      expect(typeof metadata.title).toBe('string');
      expect((metadata.title as string).length).toBeGreaterThan(0);
    }
  });

  it('should include a canonical URL with trailing slash for reforestation', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    const canonical = metadata.alternates?.canonical as string;
    expect(canonical).toMatch(/\/reforestation\/$/);
  });

  it('should include openGraph title matching the page title for reforestation', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    expect(metadata.openGraph?.title).toBe('Reforestation');
  });

  it('should include openGraph url matching the canonical URL for reforestation', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    const canonical = metadata.alternates?.canonical as string;
    expect(metadata.openGraph?.url).toBe(canonical);
  });

  it('should keep the shared openGraph fields and social card for reforestation', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    const openGraph = metadata.openGraph as { type?: string; images?: unknown };
    expect(openGraph.type).toBe('website');
    expect(metadata.openGraph?.siteName).toBe('eco-metrics earth');
    expect(openGraph.images).toEqual([
      {
        ...OG_IMAGE,
        url: '/reforestation/og-image.png',
        alt: 'eco-metrics earth | Reforestation',
      },
    ]);
  });

  it('should use the summary_large_image twitter card for reforestation', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    expect((metadata.twitter as { card?: string }).card).toBe('summary_large_image');
  });
});

describe('notFound behavior', () => {
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    // notFound() is mocked (doesn't throw), so execution continues into getCategoryIcon
    // for unregistered slugs — silence the expected dev-only warn.
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it('should call notFound() for an unknown category slug', async () => {
    const { notFound } = jest.requireMock('next/navigation') as {
      notFound: jest.Mock;
    };
    await CategoryPage({ params: Promise.resolve({ category: 'papa' }) });
    expect(notFound).toHaveBeenCalled();
  });

  it('should make no data request for an unknown category slug', async () => {
    await CategoryPage({ params: Promise.resolve({ category: 'papa' }) });

    expect(getWasteRecycling).not.toHaveBeenCalled();
    expect(getCo2Emissions).not.toHaveBeenCalled();
    expect(getGlobalTemperature).not.toHaveBeenCalled();
    expect(getEnergySources).not.toHaveBeenCalled();
    expect(getWaterFootprintProducts).not.toHaveBeenCalled();
  });

  it('should call notFound() from generateMetadata for an unknown category slug', async () => {
    const { notFound } = jest.requireMock('next/navigation') as {
      notFound: jest.Mock;
    };
    await generateMetadata({ params: Promise.resolve({ category: 'papa' }) });
    expect(notFound).toHaveBeenCalled();
  });
});

describe('CategoryPage — placeholder without a registry entry', () => {
  it('should call no registered loader for reforestation', async () => {
    await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });

    expect(getWasteRecycling).not.toHaveBeenCalled();
    expect(getCo2Emissions).not.toHaveBeenCalled();
    expect(getGlobalTemperature).not.toHaveBeenCalled();
    expect(getEnergySources).not.toHaveBeenCalled();
    expect(getWaterFootprintProducts).not.toHaveBeenCalled();
    expect(getForestArea).not.toHaveBeenCalled();
    expect(getTreeCoverLoss).not.toHaveBeenCalled();
  });
});

describe('generateStaticParams', () => {
  it('should return an array of objects with { category: string } shape', async () => {
    const params = await generateStaticParams();
    expect(Array.isArray(params)).toBe(true);
    params.forEach((param) => {
      expect(typeof param.category).toBe('string');
    });
  });

  it('should return every category except the ones with a registry entry', async () => {
    const params = await generateStaticParams();
    expect(params).toHaveLength(3);
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.WATER_FOOTPRINT });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.CO2_EMISSIONS });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.GLOBAL_TEMPERATURE });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.ENERGY_SOURCES });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.WASTE_RECYCLING });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.DEFORESTATION });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.OCEAN_HEALTH });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.AIR_QUALITY });
    expect(params).not.toContainEqual({ category: ECO_CATEGORIES.ENDANGERED_SPECIES });
  });

  it('should never be empty, because the route needs one param to pre-render without the BFF', async () => {
    expect((await generateStaticParams()).length).toBeGreaterThan(0);
  });
});

describe('CategoryPage — layout', () => {
  it('should render the content with top-anchored layout (justify-start)', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    const { container } = render(element);
    const content = container.firstElementChild;
    expect(content?.className).toContain('justify-start');
    expect(content?.className).not.toContain('justify-center');
  });

  it('should clear the mobile header with pt-header top padding', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    const { container } = render(element);
    const content = container.firstElementChild;
    expect(content?.className).toContain('pt-header');
  });
});

describe('CategoryPage snapshots', () => {
  it('should match snapshot for reforestation', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    const { asFragment } = render(element);
    expect(asFragment()).toMatchSnapshot();
  });

  it('should match snapshot for reforestation', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'reforestation' }),
    });
    const { asFragment } = render(element);
    expect(asFragment()).toMatchSnapshot();
  });
});

describe('CategoryPage — water-footprint branch', () => {
  it('should render water-footprint product content from the mocked helper', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'water-footprint' }),
    });
    render(element);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Water Footprint');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByText('Apples').length).toBeGreaterThanOrEqual(1);
  });

  it('should keep the coming-soon placeholder for non-water-footprint categories', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });
    render(element);

    expect(screen.getByText('Reforestation metrics — coming soon.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('should propagate a helper failure instead of rendering the page', async () => {
    const failure = new Error('Water footprint data could not be fetched from the BFF');
    jest.mocked(getWaterFootprintProducts).mockRejectedValueOnce(failure);

    await expect(
      CategoryPage({ params: Promise.resolve({ category: 'water-footprint' }) }),
    ).rejects.toBe(failure);
  });

  it('should fetch only the products, never the data sources catalog', async () => {
    await CategoryPage({ params: Promise.resolve({ category: 'water-footprint' }) });

    expect(getDataSources).not.toHaveBeenCalled();
  });

  it('should not call the helper for non-water-footprint categories', async () => {
    jest.mocked(getWaterFootprintProducts).mockClear();

    await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });

    expect(getWaterFootprintProducts).not.toHaveBeenCalled();
  });
});

describe('CategoryPage — co2-emissions branch', () => {
  it('should render the CO2 content from the loader below the common header', async () => {
    const element = await CategoryPage({ params: Promise.resolve({ category: 'co2-emissions' }) });
    render(element);

    expect(screen.getByRole('heading', { level: 1, name: 'CO2 Emissions' })).toBeInTheDocument();
    expect(screen.getByTestId('co2-key-figures')).toHaveTextContent('In 2023 the world emitted');
    expect(
      screen.getByRole('heading', { level: 2, name: /^CO2 emissions per capita, \d{4}/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Explore emissions by country' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/)).not.toBeInTheDocument();
  });

  it('should propagate a loader failure instead of rendering the page', async () => {
    const failure = new Error('CO2 emissions data could not be fetched from the BFF');
    jest.mocked(getCo2Emissions).mockRejectedValueOnce(failure);

    await expect(
      CategoryPage({ params: Promise.resolve({ category: 'co2-emissions' }) }),
    ).rejects.toBe(failure);
  });

  it('should not load CO2 data for other categories', async () => {
    jest.mocked(getCo2Emissions).mockClear();

    await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });

    expect(getCo2Emissions).not.toHaveBeenCalled();
  });
});

describe('CategoryPage — global-temperature branch', () => {
  it('should render the temperature content from the loader below the common header', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'global-temperature' }),
    });
    render(element);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Global Temperature' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('global-temperature-key-figures')).toHaveTextContent(
      'In 2023 the world',
    );
    expect(screen.queryByText(/coming soon/)).not.toBeInTheDocument();
  });

  it('should propagate a loader failure instead of rendering the page', async () => {
    const failure = new Error('Global temperature data could not be fetched from the BFF');
    jest.mocked(getGlobalTemperature).mockRejectedValueOnce(failure);

    await expect(
      CategoryPage({ params: Promise.resolve({ category: 'global-temperature' }) }),
    ).rejects.toBe(failure);
  });

  it('should not load temperature data for other categories', async () => {
    jest.mocked(getGlobalTemperature).mockClear();

    await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });

    expect(getGlobalTemperature).not.toHaveBeenCalled();
  });

  it('should publish the live description in the metadata', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'global-temperature' }),
    });

    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS['global-temperature']);
    expect(metadata.description).not.toMatch(/coming/);
  });
});

describe('CategoryPage — energy-sources branch', () => {
  it('should render the energy content from the loader inside the container below the header', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'energy-sources' }),
    });
    const { container } = render(element);

    expect(screen.getByRole('heading', { level: 1, name: 'Energy Sources' })).toBeInTheDocument();
    expect(screen.getByTestId('energy-key-figures')).toHaveTextContent('In 2025, renewables');
    expect(container.querySelector('.mt-8.w-full.flex.justify-center')).not.toBeNull();
    expect(screen.queryByText(/coming soon/)).not.toBeInTheDocument();
  });

  it('should propagate a loader failure instead of rendering the page', async () => {
    const failure = new Error('Energy sources data could not be fetched from the BFF');
    jest.mocked(getEnergySources).mockRejectedValueOnce(failure);

    await expect(
      CategoryPage({ params: Promise.resolve({ category: 'energy-sources' }) }),
    ).rejects.toBe(failure);
  });

  it('should not load energy data for other categories', async () => {
    jest.mocked(getEnergySources).mockClear();

    await CategoryPage({ params: Promise.resolve({ category: 'reforestation' }) });

    expect(getEnergySources).not.toHaveBeenCalled();
  });

  it('should publish the live description and the title override in the metadata', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'energy-sources' }),
    });

    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS['energy-sources']);
    expect(metadata.description).not.toMatch(/coming/);
    expect(metadata.title).toBe('Electricity Mix by Country');
  });
});

describe('CategoryPage — waste-recycling branch', () => {
  it('should render the waste content from the loader below the header', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'waste-recycling' }),
    });
    const { container } = render(element);

    expect(screen.getByTestId('waste-key-figures')).toHaveTextContent('2.33 billion tonnes');
    expect(container.querySelector('.mt-8.w-full.flex.justify-center')).not.toBeNull();
    expect(screen.queryByText(/coming soon/)).not.toBeInTheDocument();
  });

  it('should propagate a loader failure instead of rendering the page', async () => {
    const failure = new Error('Waste and recycling data could not be fetched from the BFF');
    jest.mocked(getWasteRecycling).mockRejectedValueOnce(failure);

    await expect(
      CategoryPage({ params: Promise.resolve({ category: 'waste-recycling' }) }),
    ).rejects.toBe(failure);
  });

  it('should publish the live description in the metadata', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'waste-recycling' }),
    });

    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS['waste-recycling']);
    expect(metadata.description).not.toMatch(/coming/);
  });
});

describe('CategoryPage — deforestation branch', () => {
  const SECTION_HEADINGS = ['Forest area', 'Forest change since 1990', 'Tree cover loss by cause'];

  it('should render the intro, the key figures and the three sections in that order', async () => {
    const element = await CategoryPage({
      params: Promise.resolve({ category: 'deforestation' }),
    });
    render(element);

    const intro = screen.getByText('How much forest is the world losing, where, and why?');
    const figures = screen.getByTestId('forest-key-figures');
    expect(intro.compareDocumentPosition(figures) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
      .filter((name) => SECTION_HEADINGS.includes(name ?? ''));
    expect(headings).toEqual(SECTION_HEADINGS);
  });

  it('should keep the other sections when the forest area is unavailable', async () => {
    jest.mocked(getForestArea).mockResolvedValueOnce({ kind: 'provider-unavailable' });

    const element = await CategoryPage({
      params: Promise.resolve({ category: 'deforestation' }),
    });
    render(element);

    expect(screen.queryByTestId('forest-key-figures')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Tree cover loss by cause' }),
    ).toBeInTheDocument();
  });

  it('should hide a section whose read fails and render the other one', async () => {
    jest
      .mocked(getForestArea)
      .mockRejectedValueOnce(new Error('Forest area data could not be fetched from the BFF'));

    render(await CategoryPage({ params: Promise.resolve({ category: 'deforestation' }) }));

    expect(
      screen.queryByRole('heading', { level: 2, name: 'Forest area' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Tree cover loss by cause' }),
    ).toBeInTheDocument();
  });

  it('should propagate the failure when every section read fails', async () => {
    const failure = new Error('Forest area data could not be fetched from the BFF');
    jest.mocked(getForestArea).mockRejectedValueOnce(failure);
    jest.mocked(getTreeCoverLoss).mockRejectedValueOnce(new Error('Tree cover loss failed'));

    await expect(
      CategoryPage({ params: Promise.resolve({ category: 'deforestation' }) }),
    ).rejects.toBe(failure);
  });

  it('should publish the live description in the metadata', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ category: 'deforestation' }),
    });

    expect(metadata.description).toBe(CATEGORY_DESCRIPTIONS.deforestation);
    expect(metadata.description).not.toMatch(/coming/);
  });
});

describe('CategoryPage — provider degraded states', () => {
  const daysAgo = (days: number): string =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  it('should keep the header and show the unavailable state when the provider is down with no snapshot', async () => {
    jest.mocked(getEnergySources).mockResolvedValueOnce({ kind: 'provider-unavailable' });

    const element = await CategoryPage({
      params: Promise.resolve({ category: 'energy-sources' }),
    });
    render(element);

    expect(screen.getByRole('heading', { level: 1, name: 'Energy Sources' })).toBeInTheDocument();
    expect(screen.getByTestId('data-unavailable')).toHaveTextContent(
      "We couldn't reach Our World in Data",
    );
    expect(screen.queryByTestId('energy-key-figures')).not.toBeInTheDocument();
    expect(screen.queryByTestId('stale-data-notice')).not.toBeInTheDocument();
  });

  it('should show the notice above the content for a 14-day-old stale snapshot', async () => {
    jest.mocked(getCo2Emissions).mockResolvedValueOnce({
      kind: 'ok',
      payload: { data: CO2_FIXTURE, meta: { ...CO2_META, stale: true, fetchedAt: daysAgo(14) } },
    });

    const element = await CategoryPage({ params: Promise.resolve({ category: 'co2-emissions' }) });
    render(element);

    expect(screen.getByRole('heading', { level: 1, name: 'CO2 Emissions' })).toBeInTheDocument();
    expect(screen.getByTestId('stale-data-notice')).toBeInTheDocument();
    expect(screen.getByTestId('co2-key-figures')).toBeInTheDocument();
    expect(screen.queryByTestId('data-unavailable')).not.toBeInTheDocument();
  });

  it('should keep the header, attribution and a last-retrieved line for a 40-day-old stale snapshot', async () => {
    jest.mocked(getGlobalTemperature).mockResolvedValueOnce({
      kind: 'ok',
      payload: {
        data: TEMPERATURE_FIXTURE,
        meta: { ...TEMPERATURE_META, stale: true, fetchedAt: daysAgo(40) },
      },
    });

    const element = await CategoryPage({
      params: Promise.resolve({ category: 'global-temperature' }),
    });
    render(element);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Global Temperature' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('data-unavailable')).toHaveTextContent('Last retrieved from');
    expect(screen.getByTestId('unavailable-data-attribution')).toBeInTheDocument();
    expect(screen.queryByTestId('global-temperature-key-figures')).not.toBeInTheDocument();
    expect(screen.queryByTestId('stale-data-notice')).not.toBeInTheDocument();
  });
});

describe('CategoryPage — segment config', () => {
  it('should not export revalidate: the cached read declares its lifetime', async () => {
    const page = await import('@/app/[category]/page');
    expect(page).not.toHaveProperty('revalidate');
  });

  it('should not export dynamicParams: unlisted params render on demand', async () => {
    const page = await import('@/app/[category]/page');
    expect(page).not.toHaveProperty('dynamicParams');
  });

  it('should require complete static output and allow the navigation to block', () => {
    expect(ensureStatic).toBe('navigation');
    expect(instant).toBe(false);
  });

  it('should export maxDuration as 30 to cover two 10 s fetch attempts', () => {
    expect(maxDuration).toBe(30);
  });
});
