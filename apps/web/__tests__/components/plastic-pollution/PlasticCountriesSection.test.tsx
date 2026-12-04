import { fireEvent, screen, within } from '@testing-library/react';

import { PLASTIC_MAP_CLASS_LABELS } from '@/lib/plasticCountries';

import { COUNTRIES, COUNTRIES_META } from '../../fixtures/plasticPollution';

import { COUNTRIES_SECTION, fresh, renderPage, sectionOf } from './renderPlasticPage';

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

describe('PlasticCountriesSection', () => {
  const rankingRows = () =>
    within(within(sectionOf(COUNTRIES_SECTION)).getByRole('table', { hidden: true }))
      .getAllByRole('row', { hidden: true })
      .slice(1);

  it('should open per person, sorted descending, with no country selected', () => {
    renderPage();
    const section = sectionOf(COUNTRIES_SECTION);

    expect(within(section).getByRole('radio', { name: 'Per person' })).toBeChecked();
    const perPerson = within(section).getByRole('columnheader', {
      hidden: true,
      name: /^Per person/,
    });
    expect(perPerson).toHaveAttribute('aria-sort', 'descending');
    expect(rankingRows()[0]).toHaveTextContent('Cambodia');
    expect(within(section).queryByRole('row', { selected: true, hidden: true })).toBeNull();
  });

  it('should switch the legend to the total classes and sort by total, India first at 9.28 Mt', () => {
    renderPage();
    const section = sectionOf(COUNTRIES_SECTION);

    expect(
      within(section).getByRole('list', { name: /^Classes of plastic pollution per person/i }),
    ).toHaveTextContent('No data');
    fireEvent.click(within(section).getByRole('radio', { name: 'Total' }));

    const legend = within(section).getByRole('list', { name: /^Classes of total/i });
    PLASTIC_MAP_CLASS_LABELS.total.forEach((label) =>
      expect(within(legend).getByText(label.replace(/\u00a0/g, ' '))).toBeInTheDocument(),
    );
    expect(within(legend).getByText('No data')).toBeInTheDocument();
    expect(within(legend).getAllByRole('listitem')).toHaveLength(6);
    expect(rankingRows()[0]).toHaveTextContent('India');
    expect(rankingRows()[0]).toHaveTextContent('9.28');
  });

  it('should sort by name from the Country header, follow aria-sort and renumber the ranks', () => {
    renderPage();
    const section = sectionOf(COUNTRIES_SECTION);

    fireEvent.click(within(section).getByRole('button', { hidden: true, name: /^Country/ }));

    expect(
      within(section).getByRole('columnheader', { hidden: true, name: /^Country/ }),
    ).toHaveAttribute('aria-sort', 'ascending');
    expect(
      within(section).getByRole('columnheader', { hidden: true, name: /^Per person/ }),
    ).not.toHaveAttribute('aria-sort');
    const rows = rankingRows();
    const names = rows.map(
      (row) => within(row).getByRole('rowheader', { hidden: true }).textContent ?? '',
    );
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(within(rows[0]).getAllByRole('cell', { hidden: true })[0]).toHaveTextContent('1');
    expect(within(rows[1]).getAllByRole('cell', { hidden: true })[0]).toHaveTextContent('2');
  });

  it('should show an em dash for a missing value and sort it after every value', () => {
    const entities = COUNTRIES.entities.map((entity) =>
      entity.name === 'Cambodia' ? { ...entity, perCapita: null } : entity,
    );
    renderPage({
      countries: fresh({ data: { ...COUNTRIES, entities }, meta: COUNTRIES_META }),
    });

    const rows = rankingRows();
    expect(rows[0]).not.toHaveTextContent('Cambodia');
    const last = rows.at(-1) as HTMLElement;
    expect(last).toHaveTextContent('—');
    expect(rows.find((row) => row.textContent?.includes('Cambodia'))).toHaveTextContent('—');
  });

  it('should derive the note from the payload: 52 Mt, 2020 and 57%', () => {
    renderPage();

    expect(screen.getByTestId('plastic-countries-note')).toHaveTextContent(
      /counts more than the OECD’s leakage figure.*about 52\sMt in 2020, of which about 57% was burned\.$/,
    );
    expect(screen.getByTestId('plastic-countries-credit')).toHaveTextContent(/Cottom/);
  });
});
