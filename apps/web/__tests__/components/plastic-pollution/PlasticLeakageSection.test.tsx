import { fireEvent, screen, within } from '@testing-library/react';

import { LEAKAGE } from '../../fixtures/plasticPollution';

import { renderPage, sectionOf, WASTE_SECTION, LEAKAGE_SECTION } from './renderPlasticPage';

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

describe('PlasticLeakageSection', () => {
  const funnelValues = () =>
    within(screen.getByTestId('plastic-funnel'))
      .getAllByRole('listitem')
      .map((item) => item.textContent ?? '');

  it('should follow India in the funnel and leave the garbage patch and the waste region alone', () => {
    renderPage();
    const section = sectionOf(LEAKAGE_SECTION);
    const patchBefore = screen.getByTestId('plastic-garbage-patch').textContent;
    const worldFunnel = funnelValues();

    const india = LEAKAGE.regions.find(({ name }) => name === 'India');
    fireEvent.change(within(section).getByLabelText('Region for plastic leakage'), {
      target: { value: india?.id },
    });

    expect(funnelValues()).not.toEqual(worldFunnel);
    expect(within(section).getByText(/^India: from plastic waste/)).toBeInTheDocument();
    expect(screen.getByTestId('plastic-garbage-patch').textContent).toBe(patchBefore);
    expect(within(sectionOf(WASTE_SECTION)).getByLabelText('Region for plastic waste')).toHaveValue(
      'world',
    );
  });

  it('should explain that not all mismanaged waste is leaked when the waste steps show', () => {
    renderPage();

    expect(screen.getByTestId('plastic-funnel-explainer')).toHaveTextContent(
      'Not all mismanaged or littered waste is leaked to nature',
    );
  });

  it('should start at the larger pieces and say why when the waste payload is missing', () => {
    renderPage({ waste: { kind: 'failed' } });

    expect(screen.queryByTestId('plastic-funnel-explainer')).toBeNull();
    expect(funnelValues()).toHaveLength(3);
    expect(funnelValues()[0]).toContain('19');
    expect(screen.getByTestId('plastic-funnel-note')).toHaveTextContent(
      'waste steps are unavailable',
    );
  });

  it('should list the stock table with both stocks ending at 109.4 and 30.4 (latest year first)', () => {
    renderPage();
    const table = within(sectionOf(LEAKAGE_SECTION)).getByRole('table', { hidden: true });
    const rows = within(table).getAllByRole('row', { hidden: true });

    expect(rows[1]).toHaveTextContent('109.4');
    expect(rows[1]).toHaveTextContent('30.4');
  });
});
