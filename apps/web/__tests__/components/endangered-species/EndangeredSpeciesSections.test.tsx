import { fireEvent, render, screen, within } from '@testing-library/react';

import { EndangeredSpeciesKeyFigures } from '@/components/endangered-species/EndangeredSpeciesKeyFigures';
import { IucnCategorySection } from '@/components/endangered-species/IucnCategorySection';
import { LivingPlanetIndexSection } from '@/components/endangered-species/LivingPlanetIndexSection';
import { SpeciesGroupsSection } from '@/components/endangered-species/SpeciesGroupsSection';
import { ThreatenedByCountrySection } from '@/components/endangered-species/ThreatenedByCountrySection';
import type { WorldRegion } from '@/lib/worldGeometry';

import {
  LIVING_PLANET_INDEX_FIXTURE,
  RED_LIST_FIXTURE,
  THREATENED_BY_COUNTRY_FIXTURE,
} from '../../fixtures/endangeredSpecies';

jest.mock('@/lib/scrollRowIntoRegion', () => ({ scrollRowIntoRegion: jest.fn() }));

interface Captured {
  option: { yAxis?: { data: string[] }; legend?: { selected: Record<string, boolean> } };
  palette?: string;
}
const pieCalls: Captured[] = [];
const barCalls: Captured[] = [];
const lineCalls: Captured[] = [];

jest.mock('@/components/charts/LazyPieEChart', () => ({
  LazyPieEChart: (props: Captured) => {
    pieCalls.push(props);
    return <div data-testid="pie-stub" data-palette={props.palette} />;
  },
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: (props: Captured) => {
    barCalls.push(props);
    return <div data-testid="bar-stub" />;
  },
}));
jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: (props: Captured) => {
    lineCalls.push(props);
    return <div data-testid="line-stub" />;
  },
}));

interface MapItem {
  name: string;
  value: number;
  selected?: boolean;
}

jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: ({
    buildOption,
    onRegionClick,
    ramp,
  }: {
    buildOption: (regions: readonly WorldRegion[]) => { series: { data: MapItem[] }[] };
    onRegionClick: (code: string) => void;
    ramp?: string;
  }) => {
    const data = buildOption([
      { key: 'BRA', code: 'BRA', name: 'Brazil' },
      { key: 'ARG', code: 'ARG', name: 'Argentina' },
    ]).series[0].data;
    return (
      <div
        data-testid="map-stub"
        data-ramp={ramp ?? 'heat'}
        data-selected={data
          .filter((item) => item.selected)
          .map((item) => item.name)
          .join(',')}
        data-values={data.map((item) => item.value).join(',')}
      >
        <button type="button" onClick={() => onRegionClick('ARG')}>
          Map region ARG
        </button>
      </div>
    );
  },
}));

const ATTRIBUTION = <p data-testid="attribution">Data: GBIF</p>;

beforeEach(() => {
  pieCalls.length = 0;
  barCalls.length = 0;
  lineCalls.length = 0;
});

describe('EndangeredSpeciesKeyFigures', () => {
  it('should render the four figures from the fixture in full numbers', () => {
    render(<EndangeredSpeciesKeyFigures data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Key figures' })).toBeInTheDocument();
    const value = (id: string): string | null =>
      within(screen.getByTestId(`endangered-species-figure-${id}`)).getAllByText(/./)[1]
        .textContent;
    expect(value('assessed')).toBe('175,794');
    expect(value('threatened')).toBe('49,505');
    expect(value('extinct')).toBe('951');
    expect(value('extinct-in-the-wild')).toBe('83');
    expect(screen.getByTestId('endangered-species-figure-assessed')).toHaveTextContent(
      '28.2% of them are threatened',
    );
  });

  it('should name the publication date and what the counts cover', () => {
    render(<EndangeredSpeciesKeyFigures data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    const release = screen.getByTestId('endangered-species-release');
    expect(release).toHaveTextContent('Checklist published on Jul 28, 2026');
    expect(release).toHaveTextContent('a small share of all described species');
  });

  it('should place a notice under the heading and the attribution at the end', () => {
    render(
      <EndangeredSpeciesKeyFigures
        data={RED_LIST_FIXTURE}
        notice={<p data-testid="notice">Stale</p>}
        attribution={ATTRIBUTION}
      />,
    );

    const heading = screen.getByRole('heading', { name: 'Key figures' });
    const notice = screen.getByTestId('notice');
    const figures = screen.getByTestId('endangered-species-figure-assessed');
    expect(heading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(notice.compareDocumentPosition(figures) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId('attribution')).toBeInTheDocument();
  });
});

describe('IucnCategorySection', () => {
  it('should draw the donut with the IUCN palette, not deferred, and list eight legend rows', () => {
    render(<IucnCategorySection data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'IUCN Red List categories' }),
    ).toBeVisible();
    expect(screen.getByTestId('pie-stub')).toHaveAttribute('data-palette', 'iucnCategory');
    const table = screen.getByTestId('iucn-legend-table');
    expect(within(table).getAllByRole('row')).toHaveLength(9);
    const ew = screen.getByTestId('iucn-legend-row-EW');
    expect(ew).toHaveTextContent('Extinct in the Wild');
    expect(ew).toHaveTextContent('EW');
    expect(ew).toHaveTextContent('83');
    expect(ew).toHaveTextContent('< 0.1%');
    expect(screen.getByTestId('iucn-legend-row-EX')).toHaveTextContent('951');
  });

  it('should paint each swatch from its token and never rely on color alone', () => {
    render(<IucnCategorySection data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    const swatch = screen.getByTestId('iucn-legend-row-DD').querySelector('[data-token]');
    expect(swatch).toHaveAttribute('data-token', 'iucn-dd');
    expect(swatch).toHaveStyle({ background: 'var(--iucn-dd)' });
    expect(swatch).toHaveAttribute('aria-hidden', 'true');
  });

  it('should hand the donut an option with the eight categories', () => {
    render(<IucnCategorySection data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    const { series } = pieCalls[0].option as unknown as { series: { data: unknown[] }[] };
    expect(series[0].data).toHaveLength(8);
  });
});

describe('SpeciesGroupsSection', () => {
  const rowNames = (): (string | null)[] =>
    within(screen.getByRole('table'))
      .getAllByRole('rowheader')
      .map((cell) => cell.textContent);

  it('should open on the share threatened, highest first', () => {
    render(<SpeciesGroupsSection data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    expect(screen.getByRole('radio', { name: '% threatened' })).toBeChecked();
    expect(barCalls.at(-1)?.option.yAxis?.data.slice(0, 3)).toEqual([
      'Plants*',
      'Amphibians',
      'Fungi*',
    ]);
    expect(rowNames().slice(0, 3)).toEqual(['Plants*', 'Amphibians', 'Fungi*']);
    const plantsRow = screen.getByRole('rowheader', { name: 'Plants*' }).closest('tr');
    expect(plantsRow).toHaveTextContent('42.2%');
  });

  it('should re-sort by extinct species on toggle and announce it', () => {
    render(<SpeciesGroupsSection data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Extinct species' }));

    expect(barCalls.at(-1)?.option.yAxis?.data.slice(0, 2)).toEqual(['Birds', 'Plants*']);
    expect(rowNames().slice(0, 2)).toEqual(['Birds', 'Plants*']);
    expect(screen.getByRole('status')).toHaveTextContent(
      'extinct species, by group, highest first',
    );
    const fungi = screen.getByRole('rowheader', { name: 'Fungi*' }).closest('tr');
    expect(fungi).toHaveTextContent('0');
  });

  it('should mark exactly the groups under 80% assessed and show both notes', () => {
    render(<SpeciesGroupsSection data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    const starred = rowNames().filter((name) => name?.endsWith('*'));
    expect(starred.sort()).toEqual(['Fishes*', 'Fungi*', 'Insects*', 'Plants*']);
    expect(screen.getByTestId('species-groups-footnote')).toHaveTextContent(
      '* Under 80% of the described species in this group have been assessed',
    );
    expect(screen.getByTestId('species-groups-methodology')).toHaveTextContent(
      'leaving out those classed as extinct or data deficient',
    );
  });

  it('should expose the table as a focusable scroll region with every count', () => {
    render(<SpeciesGroupsSection data={RED_LIST_FIXTURE} attribution={ATTRIBUTION} />);

    const region = screen.getByRole('region', {
      name: 'Data table for species groups, scrollable',
    });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(within(region).getAllByRole('row')).toHaveLength(9);
    expect(
      within(region).getByRole('columnheader', { name: 'Extinct in the wild' }),
    ).toBeInTheDocument();
  });
});

describe('LivingPlanetIndexSection', () => {
  it('should say what the index is and state the World change with the real minus sign', () => {
    render(
      <LivingPlanetIndexSection data={LIVING_PLANET_INDEX_FIXTURE} attribution={ATTRIBUTION} />,
    );

    const description = screen.getByTestId('lpi-description');
    expect(description).toHaveTextContent('relative abundance of monitored vertebrate populations');
    expect(description).toHaveTextContent('not a count of species or individuals');
    expect(description).toHaveTextContent(
      'By 2022 the World index was about 73% lower than in 1970',
    );
    expect(description).toHaveTextContent('(−73%)');
    expect(description.textContent).not.toContain('-73');
  });

  it('should leave the regions off by default but present in the option', () => {
    render(
      <LivingPlanetIndexSection data={LIVING_PLANET_INDEX_FIXTURE} attribution={ATTRIBUTION} />,
    );

    const { option } = lineCalls.at(-1) as Captured;
    expect(Object.values(option.legend?.selected ?? {})).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
    // Two band series, six regions and the reference line.
    expect((option as unknown as { series: unknown[] }).series).toHaveLength(9);
  });

  it('should list years newest first with an em dash for a missing value', () => {
    const regions = LIVING_PLANET_INDEX_FIXTURE.regions.map((region, index) =>
      index === 1
        ? { ...region, central: region.central.map((v, i) => (i === 52 ? null : v)) }
        : region,
    );
    render(
      <LivingPlanetIndexSection
        data={{ ...LIVING_PLANET_INDEX_FIXTURE, regions }}
        attribution={ATTRIBUTION}
      />,
    );

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('2022');
    const cells = within(rows[1]).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('0.27');
    expect(cells[3]).toHaveTextContent('—');
    expect(within(rows[rows.length - 1]).getByRole('rowheader')).toHaveTextContent('1970');
  });

  it('should keep the sentence about the index when the World has no change to state', () => {
    const regions = LIVING_PLANET_INDEX_FIXTURE.regions.map((region, index) =>
      index === 0 ? { ...region, central: region.central.map(() => null) } : region,
    );
    render(
      <LivingPlanetIndexSection
        data={{ ...LIVING_PLANET_INDEX_FIXTURE, regions }}
        attribution={ATTRIBUTION}
      />,
    );

    expect(screen.getByTestId('lpi-description')).not.toHaveTextContent('lower than in');
    expect(screen.getByTestId('lpi-description')).toHaveTextContent('Living Planet Index is');
  });
});

describe('ThreatenedByCountrySection', () => {
  const headerRow = (): HTMLElement => screen.getAllByRole('row')[0];
  const rowNames = (): (string | null)[] =>
    within(screen.getByTestId('threatened-ranking-region'))
      .getAllByRole('rowheader')
      .map((cell) => cell.textContent);

  it('should show the visible 2022 notice and no range input', () => {
    const { container } = render(
      <ThreatenedByCountrySection data={THREATENED_BY_COUNTRY_FIXTURE} attribution={ATTRIBUTION} />,
    );

    expect(screen.getByTestId('threatened-year-notice')).toHaveTextContent('Data for 2022');
    expect(container.querySelector('input[type="range"]')).toBeNull();
    expect(screen.getByTestId('map-stub')).toHaveAttribute('data-ramp', 'heat');
  });

  it('should open on the total with Brazil at 1,958 in the table', () => {
    render(
      <ThreatenedByCountrySection data={THREATENED_BY_COUNTRY_FIXTURE} attribution={ATTRIBUTION} />,
    );

    expect(screen.getByRole('radio', { name: 'Total' })).toBeChecked();
    const brazil = screen.getByRole('button', { name: 'Brazil' }).closest('tr');
    expect(brazil).toHaveTextContent('1,958');
    expect(brazil).toHaveTextContent('97');
    expect(brazil).toHaveTextContent('1,346');
    expect(
      screen.getByRole('list', { name: 'Legend: threatened species, total' }).textContent,
    ).toBe('< 5050–100100–250250–600≥ 600No data');
  });

  it('should follow the measure on toggle: map, legend, table sort and announcement', () => {
    render(
      <ThreatenedByCountrySection data={THREATENED_BY_COUNTRY_FIXTURE} attribution={ATTRIBUTION} />,
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Birds' }));

    expect(screen.getByTestId('map-stub').getAttribute('data-values')).toMatch(/^155,/);
    expect(
      screen.getByRole('list', { name: 'Legend: threatened species, birds' }).textContent,
    ).toBe('< 55–1010–2020–50≥ 50No data');
    expect(screen.getByRole('status')).toHaveTextContent('threatened species by country: birds');
    expect(within(headerRow()).getByRole('columnheader', { name: /^Birds/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  it('should show an em dash for a missing group and no total, and keep the other values', () => {
    const countries = THREATENED_BY_COUNTRY_FIXTURE.countries.map((country) =>
      country.code === 'BRA' ? { ...country, plants: null } : country,
    );
    render(
      <ThreatenedByCountrySection
        data={{ ...THREATENED_BY_COUNTRY_FIXTURE, countries }}
        attribution={ATTRIBUTION}
      />,
    );

    const brazil = screen.getByRole('button', { name: 'Brazil' }).closest('tr') as HTMLElement;
    const cells = within(brazil).getAllByRole('cell');
    expect(cells[1]).toHaveTextContent('—');
    expect(cells[2]).toHaveTextContent('97');
    expect(cells[5]).toHaveTextContent('—');
    // The map has no value for the total of Brazil.
    expect(screen.getByTestId('map-stub').getAttribute('data-values')).toMatch(/^NaN,/);
  });

  it('should share the selection between the table and the map', () => {
    render(
      <ThreatenedByCountrySection data={THREATENED_BY_COUNTRY_FIXTURE} attribution={ATTRIBUTION} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Brazil' }));
    expect(screen.getByTestId('map-stub')).toHaveAttribute('data-selected', 'BRA');
    expect(screen.getByRole('button', { name: 'Brazil' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Map region ARG' }));
    expect(screen.getByTestId('map-stub')).toHaveAttribute('data-selected', 'ARG');

    fireEvent.click(screen.getByRole('button', { name: 'Argentina' }));
    expect(screen.getByTestId('map-stub')).toHaveAttribute('data-selected', '');
  });

  it('should end a selection that has no value for the new measure', () => {
    const countries = THREATENED_BY_COUNTRY_FIXTURE.countries.map((country) =>
      country.code === 'BRA' ? { ...country, birds: null } : country,
    );
    render(
      <ThreatenedByCountrySection
        data={{ ...THREATENED_BY_COUNTRY_FIXTURE, countries }}
        attribution={ATTRIBUTION}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Brazil' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Mammals' }));
    expect(screen.getByTestId('map-stub')).toHaveAttribute('data-selected', 'BRA');
    fireEvent.click(screen.getByRole('radio', { name: 'Birds' }));
    expect(screen.getByTestId('map-stub')).toHaveAttribute('data-selected', '');
  });

  it('should sort by another column and reverse it', () => {
    render(
      <ThreatenedByCountrySection data={THREATENED_BY_COUNTRY_FIXTURE} attribution={ATTRIBUTION} />,
    );
    const first = rowNames()[0];

    fireEvent.click(screen.getByRole('button', { name: /^Fish/ }));
    expect(within(headerRow()).getByRole('columnheader', { name: /^Fish/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    fireEvent.click(screen.getByRole('button', { name: /^Fish/ }));
    expect(within(headerRow()).getByRole('columnheader', { name: /^Fish/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    expect(rowNames()[0]).not.toBe(first);
  });

  it('should list every country in the table and state that counts are not rates', () => {
    render(
      <ThreatenedByCountrySection data={THREATENED_BY_COUNTRY_FIXTURE} attribution={ATTRIBUTION} />,
    );

    expect(rowNames()).toHaveLength(THREATENED_BY_COUNTRY_FIXTURE.countries.length);
    expect(screen.getByText(/These are counts, not rates/)).toBeInTheDocument();
    expect(screen.getByText(/Mammals exclude whales and porpoises/)).toBeInTheDocument();
    expect(screen.getByText(/publishes no world total/)).toBeInTheDocument();
    expect(screen.getByTestId('threatened-ranking-note')).toHaveTextContent('A dash means');
  });
});
