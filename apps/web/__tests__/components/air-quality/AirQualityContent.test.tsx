import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';

import { AirQualityContent } from '@/components/air-quality/AirQualityContent';
import { YEAR_PLAYBACK_MS } from '@/lib/useYearPlayback';
import type { WorldRegion } from '@/lib/worldGeometry';

import {
  AQLI_META,
  EMISSIONS_FIXTURE,
  EXPOSURE_FIXTURE,
  LIFE_EXPECTANCY_FIXTURE,
  OWID_META,
  PM25_FIXTURE,
  SATPM_META,
  SOURCES_FIXTURE,
  SOURCES_META,
} from '../../fixtures/airQuality';

const REGIONS: WorldRegion[] = [
  { key: 'ARG', code: 'ARG', name: 'Argentina' },
  { key: 'HUN', code: 'HUN', name: 'Hungary' },
];

/** The charts draw nothing in jsdom: the map stub exposes its selection and a click. */
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: ({
    buildOption,
    onRegionClick,
  }: {
    buildOption: (regions: readonly WorldRegion[]) => {
      series: { data: { name: string; selected?: boolean }[] }[];
    };
    onRegionClick: (code: string) => void;
  }) => (
    <button
      type="button"
      data-testid="map-stub"
      data-selected={buildOption(REGIONS)
        .series[0].data.filter(({ selected }) => selected)
        .map(({ name }) => name)
        .join(',')}
      onClick={() => onRegionClick('ARG')}
    >
      Map region Argentina
    </button>
  ),
}));
jest.mock('@/components/charts/LazyEChart', () => ({ LazyEChart: () => null }));
jest.mock('@/components/charts/LazyBarEChart', () => ({ LazyBarEChart: () => null }));

type States = ComponentProps<typeof AirQualityContent>['states'];

const STATES: States = {
  pm25: { kind: 'fresh', payload: { data: PM25_FIXTURE, meta: OWID_META } },
  emissions: { kind: 'fresh', payload: { data: EMISSIONS_FIXTURE, meta: OWID_META } },
  lifeExpectancy: { kind: 'fresh', payload: { data: LIFE_EXPECTANCY_FIXTURE, meta: AQLI_META } },
  exposure: { kind: 'fresh', payload: { data: EXPOSURE_FIXTURE, meta: SATPM_META } },
  sources: { kind: 'fresh', payload: { data: SOURCES_FIXTURE, meta: SOURCES_META } },
};

const renderContent = (states: Partial<States> = {}) =>
  render(<AirQualityContent states={{ ...STATES, ...states }} />);

const headings = (): (string | null)[] =>
  screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);
const map = () => within(screen.getByTestId('air-pollution-map'));
const trend = () => within(screen.getByTestId('air-pollution-trend'));
const selection = () => screen.getByTestId('air-pollution-selection');
const chooseCountry = (card: ReturnType<typeof within>, name: string): void => {
  const input = card.getByRole('combobox');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: name } });
  fireEvent.click(card.getByRole('option', { name }));
};

describe('AirQualityContent', () => {
  it('should show every section in order with its attribution', () => {
    const { container } = renderContent();

    expect(headings()).toEqual([
      'How clean is the air?',
      'Your country over time',
      'Who cleaned up and who got worse',
      'What worked',
      'Where does it come from?',
      'About the data',
    ]);
    for (const testId of [
      'pm25-map-attribution',
      'exposure-attribution',
      'pm25-trend-attribution',
      'life-expectancy-cost-attribution',
      'air-emissions-attribution',
      'pm25-sources-attribution',
    ]) {
      expect(screen.getByTestId(testId)).toBeInTheDocument();
    }
    expect(container.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'CO2 Emissions' })).toHaveAttribute(
      'href',
      '/co2-emissions',
    );
  });

  it('should print the key figures', () => {
    renderContent();

    expect(screen.getByTestId('air-quality-key-figures')).toHaveTextContent(
      /^Dirty air takes 1.9 years off the average life\.In 2024, 99.5% of people/,
    );
  });

  it('should keep the sections that do not need PM2.5 when it is down', () => {
    renderContent({ pm25: { kind: 'unavailable', providerName: 'Our World in Data' } });

    expect(headings()).toEqual([
      'How clean is the air?',
      'Data temporarily unavailable',
      'What worked',
      'Where does it come from?',
      'About the data',
    ]);
    expect(screen.getByTestId('air-quality-key-figures')).toHaveTextContent('1.9 years');
  });

  it('should drop the toggles, the cost and the change lists without years of life lost', () => {
    renderContent({ lifeExpectancy: { kind: 'failed' } });

    expect(headings()).not.toContain('Who cleaned up and who got worse');
    expect(screen.queryByRole('group', { name: 'Measure' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('air-pollution-cost')).not.toBeInTheDocument();
    expect(screen.getByTestId('air-pollution-map')).toBeInTheDocument();
  });

  it('should drop the exposure sentences without exposure', () => {
    renderContent({ exposure: { kind: 'failed' } });

    expect(screen.queryByTestId('air-pollution-exposure')).not.toBeInTheDocument();
    expect(screen.getByTestId('air-quality-key-figures')).toHaveTextContent(
      'In 2024, only 2 of 6 places met',
    );
  });

  it('should show only the notes when nothing is available', () => {
    const failed = { kind: 'failed' } as const;
    const { container } = renderContent({
      pm25: failed,
      emissions: failed,
      lifeExpectancy: failed,
      exposure: failed,
      sources: failed,
    });

    expect(headings()).toEqual(['About the data']);
    expect(screen.queryByTestId('air-quality-key-figures')).not.toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
  });
});

describe('the map and the country card', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('should invite to select and state the exposure of the shown year', () => {
    renderContent();

    expect(selection()).toHaveTextContent('Select a country on the map to see its value.');
    expect(screen.getByTestId('air-pollution-exposure')).toHaveTextContent(
      'In 2024, 33.9% of the world’s people',
    );
    fireEvent.change(screen.getByRole('slider'), { target: { value: '2022' } });
    expect(screen.getByTestId('air-pollution-exposure')).toHaveTextContent('In 2022, 34.2%');
  });

  it('should share the selection and clear it on a second press', () => {
    renderContent();
    fireEvent.click(screen.getByTestId('map-stub'));

    expect(selection()).toHaveTextContent(
      'Argentina, 2024: 14.5 µg/m³, 2.9 times the WHO guideline.',
    );
    expect(screen.getByRole('link', { name: 'See it over time' })).toHaveAttribute(
      'href',
      `#${screen.getByTestId('air-pollution-trend').id}`,
    );
    expect(trend().getByRole('combobox')).toHaveValue('Argentina');
    expect(screen.getByTestId('air-pollution-cost')).toHaveTextContent(
      'People in Argentina lose about 9 months of life to air pollution (2023).',
    );

    fireEvent.click(screen.getByTestId('map-stub'));
    expect(trend().getByRole('combobox')).toHaveValue('World');
  });

  it('should highlight on the map a place chosen in the card', () => {
    renderContent();
    chooseCountry(trend(), 'Hungary');

    expect(screen.getByTestId('map-stub')).toHaveAttribute('data-selected', 'HUN');
    expect(screen.getByTestId('air-pollution-cost')).toHaveTextContent('less than 1 month');
  });

  it('should select from the ranked table and reverse its order', () => {
    renderContent();
    const region = within(screen.getByTestId('air-ranking-region'));
    fireEvent.click(region.getByRole('button', { name: 'Iceland' }));

    expect(selection()).toHaveTextContent('Iceland, 2024: 4.6 µg/m³, meets the WHO guideline.');
    expect(region.getAllByRole('rowheader')[0]).toHaveTextContent('India');
    fireEvent.click(region.getByRole('button', { name: /^PM2.5/ }));
    expect(region.getAllByRole('rowheader')[0]).toHaveTextContent('Iceland');
  });

  it('should clamp the year and change the sentences with the measure', () => {
    renderContent();
    fireEvent.click(screen.getByTestId('map-stub'));
    fireEvent.click(map().getByRole('radio', { name: 'Years of life lost' }));

    expect(screen.getByRole('slider')).toHaveValue('2023');
    expect(selection()).toHaveTextContent('Argentina, 2023: 9 months of life lost per person.');
    expect(screen.queryByTestId('air-pollution-exposure')).not.toBeInTheDocument();
    expect(screen.getByTestId('life-expectancy-map-attribution')).toBeInTheDocument();
    expect(
      map().getByText('Places ranked by years of life lost to air pollution, 2023'),
    ).toBeInTheDocument();
  });

  it('should say no data for a selected place without a value', () => {
    renderContent();
    chooseCountry(trend(), 'Hong Kong');
    fireEvent.click(map().getByRole('radio', { name: 'Years of life lost' }));
    fireEvent.click(trend().getByRole('radio', { name: 'Years of life lost' }));

    expect(selection()).toHaveTextContent('Select a country');
    expect(trend().getByText(/^Hong Kong: no data on years of life lost/)).toBeInTheDocument();
    expect(screen.queryByTestId('air-pollution-cost')).not.toBeInTheDocument();
  });

  it('should say no data for a year the place does not have', () => {
    renderContent();
    fireEvent.click(screen.getByTestId('map-stub'));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '2023' } });

    expect(selection()).toHaveTextContent('Argentina, 2023: no data.');
  });

  it('should say so when a place loses no years', () => {
    renderContent();
    chooseCountry(trend(), 'Iceland');
    fireEvent.click(map().getByRole('radio', { name: 'Years of life lost' }));

    expect(screen.getByTestId('air-pollution-cost')).toHaveTextContent(
      'Human-made pollution in Iceland is already within the WHO guideline (2023).',
    );
    expect(selection()).toHaveTextContent('Iceland, 2023: no life lost');
  });

  it('should play the years silently and stop when the slider moves', () => {
    jest.useFakeTimers();
    renderContent();
    fireEvent.click(map().getByRole('button', { name: 'Play the years' }));

    expect(screen.getByRole('slider')).toHaveValue('2022');
    expect(map().getByRole('status')).toBeEmptyDOMElement();
    act(() => jest.advanceTimersByTime(YEAR_PLAYBACK_MS));
    expect(screen.getByRole('slider')).toHaveValue('2023');

    fireEvent.change(screen.getByRole('slider'), { target: { value: '2022' } });
    act(() => jest.advanceTimersByTime(YEAR_PLAYBACK_MS * 3));
    expect(screen.getByRole('slider')).toHaveValue('2022');
    expect(map().getByRole('status')).toHaveTextContent('2022');
  });
});

describe('the change lists', () => {
  it('should list both directions with values and the population threshold', () => {
    renderContent();
    const card = within(screen.getByTestId('air-quality-changes'));

    expect(card.getByText('1 of 3 places')).toBeInTheDocument();
    expect(
      within(card.getByRole('list', { name: 'Improved the most' })).getByRole('listitem'),
    ).toHaveTextContent('Hungary20.0 → 10.0 µg/m³−50%');
    expect(
      within(card.getByRole('list', { name: 'Worsened the most' })).getAllByRole('listitem')[0],
    ).toHaveTextContent('India40.0 → 50.0 µg/m³+25%');
    expect(card.getByText(/at least 5 million people/)).toBeInTheDocument();
  });

  it('should not be rendered without any place to compare', () => {
    renderContent({
      lifeExpectancy: {
        kind: 'fresh',
        payload: {
          data: {
            ...LIFE_EXPECTANCY_FIXTURE,
            entities: LIFE_EXPECTANCY_FIXTURE.entities.slice(0, 1),
          },
          meta: AQLI_META,
        },
      },
    });

    expect(screen.queryByTestId('air-quality-changes')).not.toBeInTheDocument();
  });
});

describe('the emissions and sources cards', () => {
  it('should follow the pollutant and the place', () => {
    renderContent();
    const card = within(screen.getByTestId('air-emissions'));

    expect(card.getByText(/^Cleaning the air works/)).toBeInTheDocument();
    expect(card.getByTestId('air-emissions-change')).toHaveTextContent('48% below its peak');
    fireEvent.click(card.getByRole('radio', { name: 'Ammonia' }));
    expect(card.getByTestId('air-emissions-change')).toHaveTextContent('the highest since 2020');
    expect(card.getByText(/manure and fertilizer/)).toBeInTheDocument();
    chooseCountry(card, 'Nauru');
    expect(
      card.getByRole('heading', { name: 'Nauru: ammonia emissions (thousand tonnes per year)' }),
    ).toBeInTheDocument();
  });

  it('should list the sources of the chosen place, largest first', () => {
    renderContent();
    const card = within(screen.getByTestId('pm25-sources'));
    const names = () => card.getAllByRole('rowheader').map(({ textContent }) => textContent);

    expect(names()[0]).toBe('Homes');
    expect(names().at(-1)).toBe('Other and unexplained');
    chooseCountry(card, 'Argentina');
    expect(names()[0]).toBe('Farming');
    expect(card.getByText('Manure and fertilizer')).toBeInTheDocument();
  });
});
