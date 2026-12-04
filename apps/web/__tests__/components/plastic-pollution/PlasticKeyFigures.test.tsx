import { screen, within } from '@testing-library/react';

import { COUNTRIES, COUNTRIES_META } from '../../fixtures/plasticPollution';

import { renderPage, sectionOf, COUNTRIES_SECTION } from './renderPlasticPage';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="column-chart-stub" />,
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-chart-stub" />,
}));
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: () => <div data-testid="map-stub" />,
}));
jest.mock('@/components/charts/RenderWhenVisible', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('PlasticKeyFigures', () => {
  it('should render only the recycled figure without a leakage payload', () => {
    renderPage({ leakage: { kind: 'failed' } });

    const items = within(screen.getByTestId('plastic-key-figures')).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveAttribute('data-testid', 'plastic-key-figure-recycled');
  });

  it('should render no key figures panel without any payload', () => {
    renderPage({ waste: { kind: 'failed' }, leakage: { kind: 'failed' } });

    expect(screen.queryByTestId('plastic-key-figures')).toBeNull();
  });

  it('should keep a stale notice off the key figures panel', () => {
    renderPage({
      countries: {
        kind: 'stale-notice',
        payload: { data: COUNTRIES, meta: { ...COUNTRIES_META, stale: true } },
        providerName: 'Our World in Data',
        fetchedAt: '2026-11-20T00:00:00.000Z',
      },
    });

    expect(
      within(screen.getByTestId('plastic-key-figures')).queryByTestId('stale-data-notice'),
    ).toBe(null);
    expect(
      within(sectionOf(COUNTRIES_SECTION)).getByTestId('stale-data-notice'),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId('stale-data-notice')).toHaveLength(1);
  });
});
