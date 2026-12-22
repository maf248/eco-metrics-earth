import { render, screen, within } from '@testing-library/react';

import { OceanKeyFigures } from '@/components/ocean-health/OceanKeyFigures';
import type { OceanHealthSections } from '@/lib/oceanHealthStructuredData';

import {
  COPERNICUS_META,
  NOAA_LSA_META,
  OCEAN_HEAT_PACE_FIXTURE,
  OCEAN_PH_FIXTURE,
  OCEAN_SEA_LEVEL_FIXTURE,
  OCEAN_SEA_LEVEL_PACE_FIXTURE,
  OCEAN_SST_ANOMALY_FIXTURE,
  OCEAN_SST_DAILY_FIXTURE,
  OWID_OCEAN_META,
} from '../../fixtures/oceanHealth';

const ALL: OceanHealthSections = {
  sst: { data: OCEAN_SST_DAILY_FIXTURE, meta: COPERNICUS_META },
  anomaly: { data: OCEAN_SST_ANOMALY_FIXTURE, meta: OWID_OCEAN_META },
  seaLevel: { data: OCEAN_SEA_LEVEL_FIXTURE, meta: NOAA_LSA_META },
  ph: { data: OCEAN_PH_FIXTURE, meta: OWID_OCEAN_META },
};

/** The same sections with enough years for the two pace figures. */
const WITH_PACES: OceanHealthSections = {
  ...ALL,
  heat: { data: OCEAN_HEAT_PACE_FIXTURE, meta: OWID_OCEAN_META },
  seaLevel: { data: OCEAN_SEA_LEVEL_PACE_FIXTURE, meta: NOAA_LSA_META },
};

// Non-breaking spaces between a value and its unit read as spaces in these assertions.
const text = (testId: string): string =>
  (screen.getByTestId(testId).textContent ?? '').replace(/\u00a0/g, ' ');

describe('OceanKeyFigures', () => {
  it('should list the six figures in order, each in its own list item', () => {
    render(<OceanKeyFigures sections={WITH_PACES} />);

    const panel = screen.getByRole('region', { name: 'Key figures' });
    expect(
      within(panel)
        .getAllByRole('listitem')
        .map((item) => item.dataset.testid),
    ).toEqual([
      'ocean-key-figure-sst',
      'ocean-key-figure-warming',
      'ocean-key-figure-heat-pace',
      'ocean-key-figure-sea-level',
      'ocean-key-figure-sea-level-pace',
      'ocean-key-figure-acidity',
    ]);
  });

  it('should state the latest daily value, its anomaly, date, coverage and the record', () => {
    render(<OceanKeyFigures sections={ALL} />);

    const sst = text('ocean-key-figure-sst');
    expect(sst).toContain('20.88 °C');
    expect(sst).toContain(
      '+0.76 °C vs the 1991–2020 average, ocean between 60°S–60°N, on 9 Apr 2024',
    );
    expect(sst).toContain('Daily record since 2022: 21.11 °C on 24 Aug 2023');
    expect(sst).toContain('Source: Copernicus Climate Pulse');
    expect(sst).not.toMatch(/today|preliminary/i);
    expect(
      within(screen.getByTestId('ocean-key-figure-sst')).getByText('9 Apr 2024'),
    ).toHaveAttribute('dateTime', '2024-04-09');
  });

  it('should flag a preliminary value and use the real minus sign', () => {
    const latest = {
      ...OCEAN_SST_DAILY_FIXTURE.latest,
      anomaly: -0.154,
      status: 'preliminary' as const,
    };
    render(
      <OceanKeyFigures
        sections={{ sst: { data: { ...OCEAN_SST_DAILY_FIXTURE, latest }, meta: COPERNICUS_META } }}
      />,
    );

    expect(text('ocean-key-figure-sst')).toContain('−0.15 °C');
    expect(text('ocean-key-figure-sst')).toContain('preliminary value');
  });

  it('should say the latest day is the daily record when it is', () => {
    const { latest } = OCEAN_SST_DAILY_FIXTURE;
    render(
      <OceanKeyFigures
        sections={{
          sst: { data: { ...OCEAN_SST_DAILY_FIXTURE, record: latest }, meta: COPERNICUS_META },
        }}
      />,
    );

    expect(text('ocean-key-figure-sst')).toContain('This is the daily record since 2022.');
  });

  it('should state the ocean warming, the sea level rise and the acidity with their sources', () => {
    render(<OceanKeyFigures sections={ALL} />);

    const warming = text('ocean-key-figure-warming');
    expect(warming).toContain('+1.20 °C');
    expect(warming).toContain('World sea surface temperature in 2024, vs the 1861–1890 average');
    expect(warming).toContain('The warmest year since 2020.');
    expect(warming).toContain('Source: Met Office Hadley Centre, via Our World in Data');

    const seaLevel = text('ocean-key-figure-sea-level');
    expect(seaLevel).toContain('+10 cm');
    expect(seaLevel).toContain('Global mean sea level, 1993 average to 2024 average');
    expect(seaLevel).toContain('Trend: 3.11 mm/year');
    expect(seaLevel).toContain('Source: NOAA Laboratory for Satellite Altimetry');
    expect(seaLevel).not.toContain('via');

    const acidity = text('ocean-key-figure-acidity');
    expect(acidity).toContain('+18%');
    expect(acidity).toContain('More acidic at Hawaii, 1990–2024');
    expect(acidity).toContain('pH fell from 8.11 to 8.04 (yearly averages)');
    expect(acidity).toContain('Source: Hawaii Ocean Time-series, via Our World in Data');
  });

  it('should compare the pace of ocean heating, without an energy unit', () => {
    render(<OceanKeyFigures sections={WITH_PACES} />);

    const heat = text('ocean-key-figure-heat-pace');
    expect(heat).toContain('Ocean heat is building up faster');
    expect(heat).toContain('Over 2×');
    expect(heat).toContain(
      'Since 2005 the ocean has gained heat more than twice as fast as in 1957–2005.',
    );
    expect(heat).toContain('2025 holds the most heat on record.');
    expect(heat).toContain(
      'Source: NOAA National Centers for Environmental Information, via Our World in Data',
    );
    expect(heat).not.toContain('J');
  });

  it('should show the pace of the sea level rise, with words for its arrow', () => {
    render(<OceanKeyFigures sections={WITH_PACES} />);

    const pace = text('ocean-key-figure-sea-level-pace');
    expect(pace).toContain('Sea level is rising faster');
    expect(pace).toContain('mm per year, 1993–2002 compared with 2015–2024');
    expect(pace).toContain('Each year the sea rises about 0.08 mm faster than the year before.');
    expect(pace).toContain('Source: NOAA Laboratory for Satellite Altimetry');
    expect(pace).not.toContain('mm/year²');
    expect(screen.getByText('2.7 → 4.4')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('from 2.7 to 4.4')).toHaveClass('sr-only');
  });

  it('should leave out a pace the data do not support, and keep the sea level rise', () => {
    render(<OceanKeyFigures sections={ALL} />);

    expect(screen.queryByTestId('ocean-key-figure-heat-pace')).not.toBeInTheDocument();
    expect(screen.queryByTestId('ocean-key-figure-sea-level-pace')).not.toBeInTheDocument();
    expect(screen.getByTestId('ocean-key-figure-sea-level')).toBeInTheDocument();
  });

  it('should name a warmest year other than the latest one', () => {
    const [world, ...rest] = OCEAN_SST_ANOMALY_FIXTURE.regions;
    const data = {
      ...OCEAN_SST_ANOMALY_FIXTURE,
      regions: [{ ...world, mean: [0.8, 0.85, 1.21, 1.1, 1.096] }, ...rest],
    };
    render(<OceanKeyFigures sections={{ anomaly: { data, meta: OWID_OCEAN_META } }} />);

    expect(text('ocean-key-figure-warming')).toContain('+1.10 °C');
    expect(text('ocean-key-figure-warming')).toContain('Warmest year: 2022 (+1.21 °C)');
  });

  it('should leave out the figures of a section without data', () => {
    render(<OceanKeyFigures sections={{ ...WITH_PACES, seaLevel: undefined }} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.queryByTestId('ocean-key-figure-sea-level-pace')).not.toBeInTheDocument();
    expect(screen.queryByTestId('ocean-key-figure-sea-level')).not.toBeInTheDocument();
  });

  it('should leave out the sea level figure without two complete years', () => {
    const data = {
      ...OCEAN_SEA_LEVEL_FIXTURE,
      missions: OCEAN_SEA_LEVEL_FIXTURE.missions.slice(0, 1),
    };
    render(<OceanKeyFigures sections={{ ...ALL, seaLevel: { data, meta: NOAA_LSA_META } }} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByTestId('ocean-key-figure-sea-level')).not.toBeInTheDocument();
  });

  it.each([
    ['ocean-key-figure-sst', 'compares the day with the average of the same calendar day'],
    ['ocean-key-figure-warming', 'against the pre-industrial reference period of this dataset'],
    [
      'ocean-key-figure-sea-level',
      'First and last complete years of satellite data, annual signal removed. Trend note: no glacial isostatic adjustment correction.',
    ],
    [
      'ocean-key-figure-heat-pace',
      'Average heat gained per year down to 2,000 m. Values before 2005 are five-year averages.',
    ],
    [
      'ocean-key-figure-sea-level-pace',
      'Calculated by this site from the yearly averages of NOAA’s satellite data.',
    ],
    ['ocean-key-figure-acidity', 'Change in hydrogen ion concentration'],
  ])('should state the method of %s', (testId, note) => {
    render(<OceanKeyFigures sections={WITH_PACES} />);

    expect(text(testId)).toContain(note);
  });

  it('should say why the two temperature anomalies differ, with their reference periods', () => {
    render(<OceanKeyFigures sections={ALL} />);

    expect(text('ocean-key-figures-baselines')).toBe(
      'The two temperature anomalies are not directly comparable: the daily one covers one day ' +
        'of the ocean between 60°S–60°N against the 1991–2020 average, and the annual one a whole ' +
        'year of the world’s ocean against the earlier 1861–1890 average.',
    );
  });

  it.each([
    ['the daily section is missing', { ...ALL, sst: undefined }],
    ['the annual section is missing', { ...ALL, anomaly: undefined }],
    [
      'the annual section has no World value',
      {
        ...ALL,
        anomaly: { data: { ...OCEAN_SST_ANOMALY_FIXTURE, regions: [] }, meta: OWID_OCEAN_META },
      },
    ],
    [
      'both use the same reference period',
      {
        ...ALL,
        anomaly: {
          data: { ...OCEAN_SST_ANOMALY_FIXTURE, baseline: OCEAN_SST_DAILY_FIXTURE.baseline },
          meta: OWID_OCEAN_META,
        },
      },
    ],
  ])('should not compare the anomalies when %s', (_, sections: OceanHealthSections) => {
    render(<OceanKeyFigures sections={sections} />);

    expect(screen.queryByTestId('ocean-key-figures-baselines')).not.toBeInTheDocument();
  });

  it('should render nothing when no section has data', () => {
    const { container } = render(<OceanKeyFigures sections={{}} />);

    expect(container).toBeEmptyDOMElement();
  });
});
