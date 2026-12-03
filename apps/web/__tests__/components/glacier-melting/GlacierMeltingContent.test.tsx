import { fireEvent, render, screen, within } from '@testing-library/react';

import {
  GlacierMeltingContent,
  type GlacierMeltingPayloads,
} from '@/components/glacier-melting/GlacierMeltingContent';
import type { SectionState } from '@/components/ProviderBackedContent';
import type { SectionStates } from '@/lib/categoryPages';

import {
  GLOBAL_MASS_CHANGE,
  GLOBAL_MASS_CHANGE_META,
  REFERENCE_GLACIERS,
  REFERENCE_GLACIERS_META,
  REGIONS,
  REGIONS_META,
  SEA_ICE,
  SEA_ICE_META,
} from '../../fixtures/glacierMelting';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="column-chart-stub" />,
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-chart-stub" />,
}));

type States = SectionStates<GlacierMeltingPayloads>;

const fresh = <P extends { meta: unknown }>(payload: P): SectionState<never> =>
  ({ kind: 'fresh', payload }) as unknown as SectionState<never>;

const ALL_FRESH = (): States => ({
  globalMass: fresh({ data: GLOBAL_MASS_CHANGE, meta: GLOBAL_MASS_CHANGE_META }),
  regions: fresh({ data: REGIONS, meta: REGIONS_META }),
  referenceGlaciers: fresh({ data: REFERENCE_GLACIERS, meta: REFERENCE_GLACIERS_META }),
  seaIce: fresh({ data: SEA_ICE, meta: SEA_ICE_META }),
});

describe('GlacierMeltingContent', () => {
  it('should state the intro in numbers only, derived from the payloads', () => {
    render(<GlacierMeltingContent states={ALL_FRESH()} />);

    expect(screen.getByTestId('glacier-intro')).toHaveTextContent(
      'Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023, and Arctic summer sea ice is 36% smaller than in 1979–1988.',
    );
  });

  it('should show the three key figures in order with their sources', () => {
    render(<GlacierMeltingContent states={ALL_FRESH()} />);

    const items = within(screen.getByTestId('glacier-key-figures')).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('31 m');
    expect(items[0]).toHaveTextContent('World Glacier Monitoring Service');
    expect(items[1]).toHaveTextContent('6,542 Gt');
    expect(items[1]).toHaveTextContent('18 mm of sea level rise');
    expect(items[1]).toHaveTextContent('GlaMBIE');
    expect(items[2]).toHaveTextContent('−36%');
    expect(items[2]).toHaveTextContent('National Snow and Ice Data Center');
  });

  it('should render four sections, each under its own h2, in page order', () => {
    render(<GlacierMeltingContent states={ALL_FRESH()} />);

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      'Global glacier loss',
      'Glacier regions',
      'Long record: reference glaciers',
      'Sea ice',
    ]);
  });

  it('should emit exactly one Dataset JSON-LD block', () => {
    const { container } = render(<GlacierMeltingContent states={ALL_FRESH()} />);

    const blocks = container.querySelectorAll('script[type="application/ld+json"]');
    expect(blocks).toHaveLength(1);
    expect(JSON.parse(blocks[0].textContent ?? '{}')['@type']).toBe('Dataset');
  });

  it('should name the uncertainty level in the table header and the note', () => {
    render(<GlacierMeltingContent states={ALL_FRESH()} />);

    expect(screen.getByText('± uncertainty (95% CI, Gt)')).toBeInTheDocument();
    expect(screen.getByTestId('glacier-uncertainty-note')).toHaveTextContent('95% confidence');
  });

  it('should switch the global chart between bars and an area with a radio group', () => {
    render(<GlacierMeltingContent states={ALL_FRESH()} />);

    expect(screen.getByRole('radio', { name: 'By year' })).toBeChecked();
    expect(screen.getByTestId('column-chart-stub')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Cumulative' }));

    expect(screen.getByRole('radio', { name: 'Cumulative' })).toBeChecked();
    expect(screen.queryByTestId('column-chart-stub')).not.toBeInTheDocument();
    expect(screen.getByText('Cumulative mass (Gt)')).toBeInTheDocument();
  });

  it('should drive both sea ice views with one hemisphere toggle', () => {
    render(<GlacierMeltingContent states={ALL_FRESH()} />);
    const section = screen.getByRole('region', { name: 'Sea ice' });

    expect(within(section).getByRole('radio', { name: 'Arctic' })).toBeChecked();
    expect(section).toHaveTextContent('Showing the most recent 90 days');

    fireEvent.click(within(section).getByRole('radio', { name: 'Antarctic' }));

    expect(within(section).getByRole('radio', { name: 'Antarctic' })).toBeChecked();
    expect(section).toHaveTextContent('Antarctic sea ice extent');
    expect(screen.getByTestId('sea-ice-complete-year-note')).toHaveTextContent('not complete yet');
  });

  it('should explain the 1970 start and the averaging of the reference glaciers', () => {
    render(<GlacierMeltingContent states={ALL_FRESH()} />);

    expect(screen.getByTestId('reference-glaciers-caveat')).toHaveTextContent(
      'record starts in 1970',
    );
  });

  it('should leave out a failed section with its figure and intro clause', () => {
    const states = { ...ALL_FRESH(), seaIce: { kind: 'failed' } } as States;

    render(<GlacierMeltingContent states={states} />);

    expect(screen.queryByRole('heading', { level: 2, name: 'Sea ice' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('glacier-key-figure-sea-ice')).not.toBeInTheDocument();
    expect(screen.getByTestId('glacier-intro').textContent).not.toContain('sea ice');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Global glacier loss' }),
    ).toBeInTheDocument();
  });

  it('should show an unavailable section under its heading without its figure', () => {
    const states = {
      ...ALL_FRESH(),
      seaIce: { kind: 'unavailable', providerName: 'National Snow and Ice Data Center' },
    } as States;

    render(<GlacierMeltingContent states={states} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Sea ice' })).toBeInTheDocument();
    expect(screen.queryByTestId('glacier-key-figure-sea-ice')).not.toBeInTheDocument();
    expect(screen.getByTestId('glacier-key-figure-global')).toBeInTheDocument();
  });

  it('should render no key figures, intro or JSON-LD when every section is gone', () => {
    const failed = { kind: 'failed' } as const;
    const states = {
      globalMass: failed,
      regions: failed,
      referenceGlaciers: failed,
      seaIce: failed,
    } as States;

    const { container } = render(<GlacierMeltingContent states={states} />);

    expect(screen.queryByTestId('glacier-key-figures')).not.toBeInTheDocument();
    expect(screen.queryByTestId('glacier-intro')).not.toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
  });

  it('should show a stale notice with its data', () => {
    const states = {
      ...ALL_FRESH(),
      referenceGlaciers: {
        kind: 'stale-notice',
        providerName: 'World Glacier Monitoring Service',
        fetchedAt: '2026-11-01T00:00:00.000Z',
        payload: { data: REFERENCE_GLACIERS, meta: REFERENCE_GLACIERS_META },
      },
    } as States;

    render(<GlacierMeltingContent states={states} />);

    expect(screen.getByTestId('reference-glaciers-caveat')).toBeInTheDocument();
    expect(screen.getByTestId('stale-data-notice')).toHaveTextContent('currently unreachable');
  });
});
