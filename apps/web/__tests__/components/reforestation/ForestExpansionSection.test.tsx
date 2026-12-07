import { render, screen } from '@testing-library/react';

import { ForestExpansionSection } from '@/components/reforestation/ForestExpansionSection';
import type { ForestExpansionData } from '@eco-metrics/shared';

import { EXPANSION, EXPANSION_META } from '../../fixtures/reforestation';

interface CapturedOption {
  aria: { label: { description: string } };
  series: { data: (number | null)[] }[];
}

jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: ({ option }: { option: CapturedOption }) => (
    <div data-testid="ranking-chart" data-aria={option.aria.label.description}>
      {JSON.stringify(option.series.map(({ data }) => data))}
    </div>
  ),
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: ({ option }: { option: CapturedOption }) => (
    <div data-testid="period-chart" data-aria={option.aria.label.description}>
      {JSON.stringify(option.series.map(({ data }) => data))}
    </div>
  ),
}));
jest.mock('@/components/charts/RenderWhenVisible', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const scaled = (divisor: number): ForestExpansionData => ({
  ...EXPANSION,
  entities: EXPANSION.entities.map((entity) => ({
    ...entity,
    expansion: entity.expansion.map((value) => (value === null ? null : value / divisor)),
    afforestation: entity.afforestation.map((value) => (value === null ? null : value / divisor)),
    deforestation: entity.deforestation.map((value) => (value === null ? null : value / divisor)),
  })),
});

const renderSection = (data: ForestExpansionData) =>
  render(<ForestExpansionSection data={{ data, meta: EXPANSION_META }} />);

describe('ForestExpansionSection units', () => {
  it('should title the ranking in million hectares when a country reaches 1 million', () => {
    renderSection(EXPANSION);

    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Countries with the largest forest expansion, 2020-2025 (million hectares a year)',
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('ranking-chart').dataset.aria).toContain('million hectares per year');
    expect(screen.getByTestId('ranking-chart').textContent).toMatch(/^\[\[1,0\.4,/);
  });

  it('should title the ranking in thousand hectares when every country is small', () => {
    renderSection(scaled(100));

    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Countries with the largest forest expansion, 2020-2025 (thousand hectares a year)',
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('ranking-chart').dataset.aria).toContain(
      'thousand hectares per year',
    );
    expect(screen.getByTestId('ranking-chart').textContent).toMatch(/^\[\[10,4,/);
  });

  it('should title the country chart with the unit its values are drawn in', () => {
    const { unmount } = renderSection(EXPANSION);

    expect(
      screen.getByText(/China: forest expansion and deforestation by period/),
    ).toHaveTextContent('(million hectares a year)');
    expect(screen.getByTestId('period-chart').dataset.aria).toContain('million hectares per year');
    unmount();

    renderSection(scaled(100));

    expect(
      screen.getByText(/China: forest expansion and deforestation by period/),
    ).toHaveTextContent('(thousand hectares a year)');
    expect(screen.getByTestId('period-chart').dataset.aria).toContain('thousand hectares per year');
  });

  it('should keep the tables in the thousand hectares they print', () => {
    renderSection(EXPANSION);

    expect(
      screen.getByText(/Forest expansion by country, 2020-2025, in thousand hectares a year/),
    ).toBeInTheDocument();
    expect(screen.getAllByText('thousand ha a year').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1,500').length).toBeGreaterThan(0);
  });
});
