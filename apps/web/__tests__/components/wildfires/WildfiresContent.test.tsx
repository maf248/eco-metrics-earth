import { fireEvent, render, screen, within } from '@testing-library/react';

import { WildfiresContent, type WildfiresPayloads } from '@/components/wildfires/WildfiresContent';
import type { SectionStates } from '@/lib/categoryPages';
import { scrollRowIntoRegion } from '@/lib/scrollRowIntoRegion';
import type { WorldRegion } from '@/lib/worldGeometry';

import {
  BURNED_AREA_FIXTURE,
  EMISSIONS_FIXTURE,
  GWIS_LAND_COVER_ORIGIN,
  GWIS_TRENDS_ORIGIN,
  LAND_COVER_FIXTURE,
  WILDFIRES_META as meta,
  YEAR_TO_DATE_FIXTURE,
} from '../../fixtures/wildfires';

jest.mock('@/lib/scrollRowIntoRegion', () => ({ scrollRowIntoRegion: jest.fn() }));
jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));

interface BarsOption {
  tooltip: { formatter: (params: { dataIndex: number }) => string };
}

/** The bars draw nothing in jsdom: the stub prints the tooltip of the first year. */
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: ({ option }: { option: BarsOption }) => (
    <div data-testid="column-chart-stub">{option.tooltip.formatter({ dataIndex: 0 })}</div>
  ),
}));

interface MapOption {
  series: { data: { name: string; selected?: boolean }[] }[];
}

/** The map draws nothing in jsdom: the stub exposes the selection it would draw and a click. */
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: ({
    buildOption,
    onRegionClick,
    ramp,
  }: {
    buildOption: (regions: readonly WorldRegion[]) => MapOption;
    onRegionClick: (code: string) => void;
    ramp?: string;
  }) => (
    <div
      data-testid="map-stub"
      data-ramp={ramp ?? 'default'}
      data-selected={buildOption([{ key: 'ESP', code: 'ESP', name: 'Spain' }])
        .series[0].data.filter(({ selected }) => selected)
        .map(({ name }) => name)
        .join()}
    >
      <button type="button" onClick={() => onRegionClick('ESP')}>
        Map region ESP
      </button>
    </div>
  ),
}));

type States = SectionStates<WildfiresPayloads>;

const FRESH: States = {
  burnedArea: { kind: 'fresh', payload: { data: BURNED_AREA_FIXTURE, meta } },
  yearToDate: { kind: 'fresh', payload: { data: YEAR_TO_DATE_FIXTURE, meta } },
  landCover: { kind: 'fresh', payload: { data: LAND_COVER_FIXTURE, meta } },
  emissions: { kind: 'fresh', payload: { data: EMISSIONS_FIXTURE, meta } },
};
const UNAVAILABLE = { kind: 'unavailable', providerName: 'Our World in Data' } as const;
const TITLES = ['Burned area by country', 'The year so far', 'What burns', 'CO2 from wildfires'];

const section = (name: string) => within(screen.getByRole('region', { name }));
const headings = (): (string | null)[] =>
  screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);

function pickCountry(label: string, name: string): void {
  const input = screen.getByRole('combobox', { name: label });
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: name } });
  fireEvent.click(screen.getByRole('option', { name: new RegExp(name) }));
}

describe('WildfiresContent', () => {
  it('should render the question, the figures and the sections in order', () => {
    render(<WildfiresContent states={FRESH} />);

    expect(
      screen.getByText('How much land burns each year, where, and what burns?'),
    ).toBeInTheDocument();
    const figures = screen.getByTestId('wildfires-key-figures');
    expect(figures).toHaveTextContent(
      'In 2025, 265 million hectares burned worldwide. In 2024, it was 351 million.',
    );
    expect(figures).toHaveTextContent(
      'The highest year since 2012 was 2015, with 444 million hectares.',
    );
    expect(headings()).toEqual([...TITLES, 'About the data', 'Related topics']);
  });

  it('should not judge, blame or predict anywhere on the page', () => {
    const { container } = render(<WildfiresContent states={FRESH} />);

    expect(container.textContent).not.toMatch(
      /\b(worse|better|improv\w+|alarming|falling|will|because of|record)\b/i,
    );
  });

  it('should credit the provider and each producer, and say that the data is adapted', () => {
    render(<WildfiresContent states={FRESH} />);

    for (const [id, dataset] of [
      ['burned-area', GWIS_TRENDS_ORIGIN],
      ['year-to-date', GWIS_TRENDS_ORIGIN],
      ['land-cover', GWIS_LAND_COVER_ORIGIN],
      ['emissions', GWIS_TRENDS_ORIGIN],
    ] as const) {
      const line = screen.getByTestId(`${id}-attribution`);
      expect(within(line).getByRole('link', { name: dataset.title })).toHaveAttribute(
        'href',
        dataset.url,
      );
      expect(within(line).getByRole('link', { name: 'Our World in Data' })).toBeInTheDocument();
      expect(line).toHaveTextContent('Global Wildfire Information System (GWIS)');
      expect(line).toHaveTextContent('CC BY 4.0');
      expect(line).toHaveTextContent('Adapted by eco-metrics earth.');
    }
    expect(screen.getByTestId('burned-area-attribution')).toHaveTextContent('FAOSTAT');
  });

  it('should state the four points of the methodology and link the related pages', () => {
    render(<WildfiresContent states={FRESH} />);

    expect(
      within(screen.getByTestId('wildfires-methodology')).getAllByRole('listitem'),
    ).toHaveLength(4);
    for (const [name, href] of [
      ['Deforestation', '/deforestation'],
      ['CO2 Emissions', '/co2-emissions'],
      ['Air Quality', '/air-quality'],
    ]) {
      expect(screen.getByRole('link', { name }).getAttribute('href')).toMatch(
        new RegExp(`^${href}/?$`),
      );
    }
  });

  it('should keep the other sections when one is unavailable', () => {
    render(<WildfiresContent states={{ ...FRESH, yearToDate: UNAVAILABLE }} />);

    expect(section('The year so far').getByTestId('data-unavailable')).toBeInTheDocument();
    expect(screen.getAllByTestId('data-unavailable')).toHaveLength(1);
    expect(screen.getByTestId('land-cover-shares')).toBeInTheDocument();
  });

  it('should show the stale notice in the section with aged data only', () => {
    const payload = { data: EMISSIONS_FIXTURE, meta: { ...meta, stale: true } };
    render(
      <WildfiresContent
        states={{
          ...FRESH,
          emissions: {
            kind: 'stale-notice',
            payload,
            providerName: 'Our World in Data',
            fetchedAt: '2026-11-10T00:00:00.000Z',
          },
        }}
      />,
    );

    expect(section('CO2 from wildfires').getByTestId('stale-data-notice')).toBeInTheDocument();
    expect(screen.getAllByTestId('stale-data-notice')).toHaveLength(1);
    expect(section('CO2 from wildfires').getByRole('table')).toBeInTheDocument();
  });

  it('should leave out the key figures and the section when burned area failed', () => {
    render(<WildfiresContent states={{ ...FRESH, burnedArea: { kind: 'failed' } }} />);

    expect(screen.queryByTestId('wildfires-key-figures')).not.toBeInTheDocument();
    expect(headings()).toEqual([...TITLES.slice(1), 'About the data', 'Related topics']);
  });

  it('should declare one Dataset, and none without data', () => {
    const blocks = (root: HTMLElement) =>
      root.querySelectorAll('script[type="application/ld+json"]');
    const { container, unmount } = render(<WildfiresContent states={FRESH} />);
    expect(blocks(container)).toHaveLength(1);
    unmount();

    const none = render(
      <WildfiresContent
        states={{
          burnedArea: UNAVAILABLE,
          yearToDate: UNAVAILABLE,
          landCover: UNAVAILABLE,
          emissions: UNAVAILABLE,
        }}
      />,
    );
    expect(blocks(none.container)).toHaveLength(0);
  });
});

describe('burned area by country', () => {
  const NAME = 'Burned area by country';

  it('should open on the share of land of the last complete year', () => {
    render(<WildfiresContent states={FRESH} />);

    const view = section(NAME);
    expect(view.getByRole('heading', { name: 'Share of land burned, 2025' })).toBeInTheDocument();
    expect(view.getByText('≥ 15%')).toBeInTheDocument();
    expect(view.getByText('No data')).toBeInTheDocument();
    expect(view.getByRole('combobox')).toHaveValue('World');
    expect(view.getByTestId('map-stub')).toHaveAttribute('data-selected', '');
  });

  it('should switch the map, the legend, the ranking and the bars to hectares', () => {
    render(<WildfiresContent states={FRESH} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Hectares' }));

    const view = section(NAME);
    expect(view.getByRole('heading', { name: 'Hectares burned, 2025' })).toBeInTheDocument();
    expect(view.getByText('≥ 10 million')).toBeInTheDocument();
    expect(
      view.getByRole('table', { name: 'Places ranked by hectares burned, 2025' }),
    ).toBeInTheDocument();
    expect(
      view.getByRole('heading', { name: 'World: area burned each year (million hectares)' }),
    ).toBeInTheDocument();
  });

  it('should share the place between the map, the ranking and the bars, and go back to World', () => {
    render(<WildfiresContent states={FRESH} />);
    const view = section(NAME);

    fireEvent.click(view.getByRole('button', { name: 'Map region ESP' }));

    expect(view.getByTestId('map-stub')).toHaveAttribute('data-selected', 'ESP');
    expect(view.getByTestId('burned-area-selection')).toHaveTextContent(
      'Spain, 2025: 397,253 hectares burned, 0.79% of its land.',
    );
    expect(view.getByRole('combobox')).toHaveValue('Spain');
    const row = view.getByRole('button', { name: /Spain/, pressed: true });

    fireEvent.click(row);

    expect(view.getByRole('combobox')).toHaveValue('World');
    expect(view.getByTestId('burned-area-selection')).toHaveTextContent(
      'Select a country on the map to see its values.',
    );
  });

  it('should move the map and the ranking with the slider and leave the bars', () => {
    render(<WildfiresContent states={FRESH} />);
    const view = section(NAME);

    fireEvent.change(view.getByRole('slider'), { target: { value: '2015' } });

    expect(view.getByRole('heading', { name: 'Share of land burned, 2015' })).toBeInTheDocument();
    const table = view.getByRole('table', { name: 'Places ranked by share of land burned, 2015' });
    expect(within(table).getAllByRole('row')[1]).toHaveTextContent('1South Sudan40.87%');
    expect(within(table).queryByText('World')).not.toBeInTheDocument();
  });

  it('should reverse the ranking and keep the selected row in view when it opens', () => {
    render(<WildfiresContent states={FRESH} />);
    const view = section(NAME);
    const table = view.getByRole('table', { name: /^Places ranked/ });

    fireEvent.click(within(table).getByRole('button', { name: /% of land/ }));
    expect(within(table).getAllByRole('row')[1]).toHaveTextContent('American Samoa');

    fireEvent.click(within(table).getByRole('button', { name: /Spain/ }));
    jest.mocked(scrollRowIntoRegion).mockClear();
    const details = table.closest('details') as HTMLDetailsElement;
    details.open = true;
    fireEvent(details, new Event('toggle'));

    expect(scrollRowIntoRegion).toHaveBeenCalledWith(
      view.getByTestId('burned-area-ranking-region'),
      within(table).getByRole('button', { name: /Spain/ }).closest('tr'),
    );
  });

  it('should print the value of a year in the tooltip of the bars, in the chosen measure', () => {
    render(<WildfiresContent states={FRESH} />);
    const bars = () => section(NAME).getByTestId('column-chart-stub');
    expect(bars()).toHaveTextContent('2012<br/><strong>3.11% of land</strong>');

    fireEvent.click(screen.getByRole('radio', { name: 'Hectares' }));

    expect(bars()).toHaveTextContent('2012<br/><strong>438 million hectares</strong>');
  });

  it('should list both measures of the place per year', () => {
    render(<WildfiresContent states={FRESH} />);
    pickCountry('Country for the area burned each year', 'Aland Islands');

    const rows = section(NAME).getByRole('table', { name: /^Aland Islands/ });
    // A share that is not reported is a dash, never a zero.
    expect(within(rows).getAllByRole('row')[1]).toHaveTextContent('20250—');
  });

  it('should tell a share that rounds to zero from a year without fires in the table', () => {
    const [world] = BURNED_AREA_FIXTURE.entities;
    const tiny = { ...world, area: world.area.map(() => 12), share: world.share.map(() => 0) };
    render(
      <WildfiresContent
        states={{
          ...FRESH,
          burnedArea: {
            kind: 'fresh',
            payload: { data: { ...BURNED_AREA_FIXTURE, entities: [tiny] }, meta },
          },
        }}
      />,
    );

    const rows = section(NAME).getByRole('table', { name: /^World: area burned/ });
    expect(within(rows).getAllByRole('row')[1]).toHaveTextContent('202512< 0.01%');
  });
});

describe('the year so far', () => {
  it('should say up to which week the data goes and state both years', () => {
    render(<WildfiresContent states={FRESH} />);

    const view = section('The year so far');
    expect(view.getByText(/The 2026 data goes up to week 49\./)).toBeInTheDocument();
    expect(view.getByTestId('year-to-date-sentence')).toHaveTextContent(
      'World: by week 49, 225 million hectares had burned in 2026 and 254 million hectares in 2025.',
    );
  });

  it('should follow the selected country with its own unit and weeks', () => {
    render(<WildfiresContent states={FRESH} />);
    pickCountry('Country for the year so far', 'Spain');

    const view = section('The year so far');
    expect(
      view.getByRole('heading', {
        name: 'Spain: area burned since the start of the year (thousand hectares)',
      }),
    ).toBeInTheDocument();
    const rows = within(view.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(53);
    expect(rows[1]).toHaveTextContent('52—397,25345,336397,253');
    expect(rows[4]).toHaveTextContent('49262,834397,253');
    // The other sections keep their own place.
    expect(section('CO2 from wildfires').getByRole('combobox')).toHaveValue('World');
  });

  it('should leave out the sentence when the last week has no value', () => {
    const [world] = YEAR_TO_DATE_FIXTURE.entities;
    const blank = { ...world, current: world.current.map(() => null) };
    render(
      <WildfiresContent
        states={{
          ...FRESH,
          yearToDate: {
            kind: 'fresh',
            payload: { data: { ...YEAR_TO_DATE_FIXTURE, entities: [blank] }, meta },
          },
        }}
      />,
    );

    expect(screen.queryByTestId('year-to-date-sentence')).not.toBeInTheDocument();
  });
});

describe('what burns', () => {
  it('should name each type of land with its share and say the measurement differs', () => {
    render(<WildfiresContent states={FRESH} />);

    const view = section('What burns');
    expect(
      within(view.getByTestId('land-cover-shares'))
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['43% Savannas', '43% Shrublands and grasslands', '7% Forests', '7% Croplands']);
    expect(view.getByText(/different satellite measurement/)).toBeInTheDocument();
    expect(view.getByRole('columnheader', { name: 'Other land' })).toBeInTheDocument();
  });

  it('should keep the table when no year can be split', () => {
    const none = LAND_COVER_FIXTURE.world.forests.map(() => null);
    render(
      <WildfiresContent
        states={{
          ...FRESH,
          landCover: {
            kind: 'fresh',
            payload: {
              data: {
                ...LAND_COVER_FIXTURE,
                world: { ...LAND_COVER_FIXTURE.world, forests: none },
              },
              meta,
            },
          },
        }}
      />,
    );

    expect(screen.queryByTestId('land-cover-bar')).not.toBeInTheDocument();
    expect(section('What burns').getByRole('table')).toBeInTheDocument();
  });
});

describe('CO2 from wildfires', () => {
  it('should show the World and then the selected country in million tonnes', () => {
    render(<WildfiresContent states={FRESH} />);
    const view = section('CO2 from wildfires');
    expect(within(view.getByRole('table')).getAllByRole('row')[1]).toHaveTextContent('20254,620');

    pickCountry('Country for CO2 from wildfires', 'Canada');

    expect(
      view.getByRole('heading', {
        name: 'Canada: CO2 released by wildfires each year (million tonnes)',
      }),
    ).toBeInTheDocument();
    expect(within(view.getByRole('table')).getAllByRole('row')[1]).toHaveTextContent('2025741');
    expect(view.getByTestId('column-chart-stub')).toHaveTextContent(/million tonnes of CO2/);
    expect(view.getByText(/can offset part of these emissions/)).toBeInTheDocument();
  });
});
