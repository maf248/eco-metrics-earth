import { fireEvent, screen, within } from '@testing-library/react';

import { WASTE } from '../../fixtures/plasticPollution';

import { renderPage, sectionOf, WASTE_SECTION } from './renderPlasticPage';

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

describe('PlasticWasteSection', () => {
  it('should default to World with the 15 OECD regions and a 44 px labelled selector', () => {
    renderPage();
    const select = within(sectionOf(WASTE_SECTION)).getByLabelText('Region for plastic waste');

    expect(select).toHaveValue('world');
    expect(within(select).getAllByRole('option')).toHaveLength(16);
    expect(within(select).getAllByRole('option')[0]).toHaveTextContent('World');
    expect(select).toHaveClass('min-h-11');
    expect(within(sectionOf(WASTE_SECTION)).getByText('Showing World')).toHaveAttribute(
      'role',
      'status',
    );
  });

  it('should name the intro fates with the mismanaged or littered gloss', () => {
    renderPage();

    expect(sectionOf(WASTE_SECTION)).toHaveTextContent(
      'buried (landfilled), or mismanaged or littered (dumped, burned in the open or dropped as litter)',
    );
  });

  it('should follow China in the table and the live region, fetching nothing', () => {
    const fetchSpy = jest.fn();
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchSpy,
      configurable: true,
      writable: true,
    });
    renderPage();
    const section = sectionOf(WASTE_SECTION);

    fireEvent.change(within(section).getByLabelText('Region for plastic waste'), {
      target: { value: WASTE.regions.find(({ name }) => name === 'China')?.id },
    });

    const china = WASTE.regions.find(({ name }) => name === 'China');
    expect(china).toBeDefined();
    expect(within(section).getByLabelText('Region for plastic waste')).toHaveValue(china?.id);
    expect(within(section).getByText('Showing China')).toBeInTheDocument();
    expect(within(section).getByText(/^China: what happens to plastic waste/)).toBeInTheDocument();
    expect(
      within(section).getByRole('table', { hidden: true, name: /^China: plastic waste by/ }),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    Reflect.deleteProperty(globalThis, 'fetch');
  });

  it('should note that the mismanaged series includes littered plastic', () => {
    renderPage();

    expect(screen.getByTestId('plastic-waste-note')).toHaveTextContent(
      'The OECD counts littered plastic together with mismanaged waste',
    );
    expect(screen.getByTestId('plastic-waste-note')).toHaveTextContent(
      'sum of the 15 OECD regions',
    );
  });
});
