import { ProviderDataError } from '../../src/common/errors/provider-error';
import {
  buildLivingPlanetIndexData,
  type BuildLivingPlanetIndexInput,
} from '../../src/modules/endangered-species/living-planet-index.service';
import { buildRedListData } from '../../src/modules/endangered-species/red-list.service';
import { buildThreatenedByCountryData } from '../../src/modules/endangered-species/threatened-by-country.service';
import type { GbifChecklist } from '../../src/modules/providers/gbif/gbif-client.service';
import { GBIF_GROUPS } from '../../src/modules/providers/gbif/gbif.constants';
import {
  parseGbifDataset,
  parseGbifThreatCounts,
} from '../../src/modules/providers/gbif/gbif.parser';
import type { OwidIndicatorMetadata } from '../../src/modules/providers/owid/owid.types';
import {
  parseGrapherNamedTable,
  selectNamedSeries,
} from '../../src/modules/providers/owid/parseGrapherCsv';
import type { WorldBankThreatenedSpecies } from '../../src/modules/providers/world-bank/world-bank.parser';

import { fixture, jsonFixture } from './helpers';

const REGION_NAMES = [
  'World',
  'Africa',
  'Asia and Pacific',
  'Europe and Central Asia',
  'Latin America and the Caribbean',
  'North America',
];

function checklist(): GbifChecklist {
  return {
    dataset: parseGbifDataset(jsonFixture('gbif/dataset.json')),
    overall: parseGbifThreatCounts(jsonFixture('gbif/overall.json'), 'overall').counts,
    groups: GBIF_GROUPS.map(({ id }) => ({
      id,
      counts: parseGbifThreatCounts(jsonFixture(`gbif/${id}.json`), id).counts,
    })),
    retrievedAt: '2026-11-28T00:00:00.000Z',
  };
}

function lpiInput(): BuildLivingPlanetIndexInput {
  const table = parseGrapherNamedTable(fixture('living-planet-index.csv'));
  return {
    series: selectNamedSeries(table, REGION_NAMES, ['lpi_final', 'ci_high', 'ci_low']),
    metadata: { updatedAt: '2026-10-08T05:38:48.000Z' } as OwidIndicatorMetadata,
  };
}

const sum = (counts: Record<string, number>): number =>
  Object.values(counts).reduce((total, value) => total + value, 0);

describe('buildRedListData', () => {
  it('should build the counts, the eight groups in order and the dataset identity', () => {
    const { data, lastUpdated } = buildRedListData(checklist());

    expect(lastUpdated).toBe('2026-07-30T02:30:35.334Z');
    expect(data.dataset.publishedAt).toBe('2026-07-28');
    expect(data.groups.map(({ id }) => id)).toEqual(GBIF_GROUPS.map(({ id }) => id));
    expect(data.groups[0]).toMatchObject({ id: 'mammals', name: 'Mammals' });
    expect(data.origin.title).toBe('The IUCN Red List of Threatened Species');
  });

  it('should carry the counts of the captured responses', () => {
    const { data } = buildRedListData(checklist());

    // The checklist lists 115 of its 175,909 species without a Red List category.
    expect(sum(data.counts)).toBe(175909 - 115);
    const assessed = Object.fromEntries(data.groups.map(({ id, counts }) => [id, sum(counts)]));
    expect(assessed).toEqual({
      mammals: 6054,
      birds: 11185,
      amphibians: 8095,
      reptiles: 10370,
      fishes: 29371,
      insects: 14528,
      plants: 78323,
      fungi: 1351,
    });
  });

  it('should be pure: equal results and an untouched input', () => {
    const input = checklist();
    const snapshot = structuredClone(input);

    const first = buildRedListData(input);
    const second = buildRedListData(input);

    expect(second).toEqual(first);
    expect(input).toEqual(snapshot);
    first.data.counts.LC = 0;
    expect(input.overall.LC).toBe(91517);
  });
});

describe('buildLivingPlanetIndexData', () => {
  it('should build six aligned regions with the World first', () => {
    const { data, lastUpdated } = buildLivingPlanetIndexData(lpiInput());

    expect(lastUpdated).toBe('2026-10-08T05:38:48.000Z');
    expect(data.regions.map(({ name }) => name)).toEqual(REGION_NAMES);
    expect(data.regions.map(({ code }) => code)).toEqual([
      'world',
      'africa',
      'asia-and-pacific',
      'europe-and-central-asia',
      'latin-america-and-the-caribbean',
      'north-america',
    ]);
    expect([data.startYear, data.endYear, data.baseYear]).toEqual([1970, 2022, 1970]);
    expect(data.regions[0].central[0]).toBe(1);
  });

  it('should round to four decimals', () => {
    const { data } = buildLivingPlanetIndexData(lpiInput());

    for (const region of data.regions) {
      for (const value of [...region.central, ...region.lower, ...region.upper]) {
        expect(value === null || Math.round(value * 10000) / 10000 === value).toBe(true);
      }
    }
  });

  it('should align regions that cover different years with null', () => {
    const input = lpiInput();
    const africa = input.series.find(({ entityName }) => entityName === 'Africa');
    if (!africa) {
      throw new Error('fixture has no Africa');
    }
    africa.years = africa.years.slice(2);
    for (const column of Object.keys(africa.values)) {
      africa.values[column] = africa.values[column].slice(2);
    }
    africa.values.lpi_final[0] = null;

    const { data } = buildLivingPlanetIndexData(input);

    const [, africaRegion] = data.regions;
    expect(africaRegion.central).toHaveLength(53);
    expect(africaRegion.central.slice(0, 3)).toEqual([null, null, null]);
    expect(africaRegion.lower[2]).not.toBeNull();
  });

  it('should not serve entities that are not requested regions', () => {
    const input = lpiInput();
    input.series.push({
      entityName: 'Freshwater',
      years: [1970],
      values: { lpi_final: [1], ci_high: [1], ci_low: [1] },
    });

    const { data } = buildLivingPlanetIndexData(input);

    expect(data.regions.map(({ name }) => name)).not.toContain('Freshwater');
  });

  it('should throw ProviderDataError for a missing region', () => {
    const input = lpiInput();
    input.series = input.series.filter(
      ({ entityName }) => entityName !== 'Europe and Central Asia',
    );

    expect(() => buildLivingPlanetIndexData(input)).toThrow(ProviderDataError);
    expect(() => buildLivingPlanetIndexData(input)).toThrow(/Europe and Central Asia/);
  });

  it('should throw ProviderDataError for a missing column', () => {
    const input = lpiInput();
    delete input.series[1].values.ci_high;

    expect(() => buildLivingPlanetIndexData(input)).toThrow(/ci_high/);
  });

  it('should throw ProviderDataError when the World does not start at 1', () => {
    const input = lpiInput();
    input.series[0].values.lpi_final[0] = 0.9;

    expect(() => buildLivingPlanetIndexData(input)).toThrow(/expected 1/);
  });

  it('should throw ProviderDataError when the World has no value in the first year', () => {
    const input = lpiInput();
    input.series[0].values.lpi_final[0] = null;

    expect(() => buildLivingPlanetIndexData(input)).toThrow(ProviderDataError);
  });

  it('should be pure: equal results and an untouched input', () => {
    const input = lpiInput();
    const snapshot = structuredClone(input);

    const first = buildLivingPlanetIndexData(input);

    expect(buildLivingPlanetIndexData(input)).toEqual(first);
    expect(input).toEqual(snapshot);
  });
});

describe('buildThreatenedByCountryData', () => {
  const parsed = (): WorldBankThreatenedSpecies => ({
    year: 2022,
    lastUpdated: '2026-11-11T00:00:00.000Z',
    countries: [
      { code: 'ZMB', name: 'Zambia', mammals: 10, birds: 5, fish: null, plants: 7 },
      { code: 'ARG', name: 'Argentina', mammals: 39, birds: 54, fish: 83, plants: 73 },
      { code: 'OWID_KOS', name: 'Kosovo', mammals: 1, birds: null, fish: null, plants: null },
    ],
  });

  it('should sort the countries by name and keep null as null', () => {
    const { data, lastUpdated } = buildThreatenedByCountryData(parsed());

    expect(data.countries.map(({ name }) => name)).toEqual(['Argentina', 'Kosovo', 'Zambia']);
    expect(data.countries[2].fish).toBeNull();
    expect(data.year).toBe(2022);
    expect(lastUpdated).toBe('2026-11-11T00:00:00.000Z');
  });

  it('should compute no total and no percentage', () => {
    const { data } = buildThreatenedByCountryData(parsed());

    for (const country of data.countries) {
      expect(Object.keys(country).sort()).toEqual([
        'birds',
        'code',
        'fish',
        'mammals',
        'name',
        'plants',
      ]);
    }
  });

  it('should be pure: equal results and an untouched input', () => {
    const input = parsed();
    const snapshot = structuredClone(input);

    const first = buildThreatenedByCountryData(input);

    expect(buildThreatenedByCountryData(input)).toEqual(first);
    expect(input).toEqual(snapshot);
  });
});
