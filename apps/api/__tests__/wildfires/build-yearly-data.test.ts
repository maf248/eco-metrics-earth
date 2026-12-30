import { ProviderDataError } from '../../src/common/errors/provider-error';
import {
  type BuildBurnedAreaInput,
  buildBurnedAreaData,
} from '../../src/modules/wildfires/burned-area.service';
import {
  type BuildWildfireEmissionsInput,
  buildWildfireEmissionsData,
} from '../../src/modules/wildfires/wildfire-emissions.service';

import {
  ALLOWED_CODES,
  AREA_SLUG,
  EMISSIONS_SLUG,
  SHARE_SLUG,
  chartSeries,
  metadata,
  syntheticSeries,
} from './helpers';

const AFTER_2026 = '2027-01-30T00:00:00.000Z';

function areaInput(changes: Partial<BuildBurnedAreaInput> = {}): BuildBurnedAreaInput {
  return {
    area: chartSeries(AREA_SLUG, 'area_ha'),
    share: chartSeries(SHARE_SLUG, 'share_area_ha'),
    areaMetadata: metadata(AREA_SLUG),
    shareMetadata: metadata(SHARE_SLUG),
    allowedCodes: ALLOWED_CODES,
    ...changes,
  };
}

function emissionsInput(
  changes: Partial<BuildWildfireEmissionsInput> = {},
): BuildWildfireEmissionsInput {
  return {
    co2: chartSeries(EMISSIONS_SLUG, 'co2'),
    metadata: metadata(EMISSIONS_SLUG),
    allowedCodes: ALLOWED_CODES,
    ...changes,
  };
}

describe('buildBurnedAreaData', () => {
  it('should align the real values from 2012 to the last complete year, World first', () => {
    const { data, lastUpdated } = buildBurnedAreaData(areaInput());

    expect([data.startYear, data.endYear]).toEqual([2012, 2025]);
    expect(data.units).toEqual({ area: 'hectares', share: '% of land area' });
    expect(data.dataset.version).toBe('2026-12-10');
    expect(lastUpdated).toBe('2026-12-11T10:43:47.000Z');
    const [world] = data.entities;
    expect(world.code).toBe('OWID_WRL');
    expect(world.area).toHaveLength(14);
    expect(world.area[0]).toBe(437_670_750);
    expect(world.area[3]).toBe(443_511_650);
    expect(world.area[13]).toBe(265_367_600);
    expect(world.share[12]).toBe(2.49);
    expect(world.share[13]).toBe(1.88);
  });

  it('should include 2026 when the provider updates the data after the year ends', () => {
    const { data } = buildBurnedAreaData(
      areaInput({
        areaMetadata: metadata(AREA_SLUG, { updatedAt: AFTER_2026 }),
        shareMetadata: metadata(SHARE_SLUG, { updatedAt: AFTER_2026 }),
      }),
    );

    expect(data.endYear).toBe(2026);
    expect(data.entities[0].area[14]).toBe(225_396_380);
  });

  it('should end both measures at the earlier year when only one indicator was updated', () => {
    const { data, lastUpdated } = buildBurnedAreaData(
      areaInput({ areaMetadata: metadata(AREA_SLUG, { updatedAt: AFTER_2026 }) }),
    );

    expect(data.endYear).toBe(2025);
    expect(data.entities.every(({ area }) => area.length === 14)).toBe(true);
    expect(lastUpdated).toBe(AFTER_2026);
  });

  it('should keep a reported 0 as 0 and a missing value as null', () => {
    const { data } = buildBurnedAreaData(areaInput());
    const byCode = new Map(data.entities.map((entity) => [entity.code, entity]));

    expect(byCode.get('ASM')?.share.every((value) => value === 0)).toBe(true);
    expect(byCode.get('ALA')?.area.every((value) => value === 0)).toBe(true);
    expect(byCode.get('ALA')?.share.every((value) => value === null)).toBe(true);
  });

  it('should leave out regions and aggregates', () => {
    const africa = syntheticSeries('OWID_AFR', 'Africa', [[2025, 100]]);
    const { data } = buildBurnedAreaData(
      areaInput({ area: [...chartSeries(AREA_SLUG, 'area_ha'), africa] }),
    );

    expect(data.entities.map(({ code }) => code)).not.toContain('OWID_AFR');
  });

  it('should reject an unexpected unit in either indicator', () => {
    expect(() =>
      buildBurnedAreaData(areaInput({ areaMetadata: metadata(AREA_SLUG, { unit: 'km²' }) })),
    ).toThrow('expected "hectares"');
    expect(() =>
      buildBurnedAreaData(areaInput({ shareMetadata: metadata(SHARE_SLUG, { unit: 'ratio' }) })),
    ).toThrow('expected "%"');
  });

  it('should reject a chart that answers with a single World year', () => {
    const single = [syntheticSeries('OWID_WRL', 'World', [[2025, 1]])];

    expect(() => buildBurnedAreaData(areaInput({ share: single }))).toThrow('fewer than 2 years');
    expect(() => buildBurnedAreaData(areaInput({ area: [] }))).toThrow(ProviderDataError);
  });
});

describe('buildWildfireEmissionsData', () => {
  it('should align whole tonnes from 2003 to the last complete year, World first', () => {
    const { data, lastUpdated } = buildWildfireEmissionsData(emissionsInput());

    expect([data.startYear, data.endYear, data.unit]).toEqual([2003, 2025, 'tonnes']);
    expect(data.entities[0].code).toBe('OWID_WRL');
    expect(data.entities[0].co2).toHaveLength(23);
    expect(data.entities[0].co2.slice(-2)).toEqual([6_168_882_700, 4_620_358_700]);
    expect(lastUpdated).toBe('2026-12-10T21:31:57.000Z');
  });

  it('should include 2026 when the provider updates the data after the year ends', () => {
    const { data } = buildWildfireEmissionsData(
      emissionsInput({ metadata: metadata(EMISSIONS_SLUG, { updatedAt: AFTER_2026 }) }),
    );

    expect(data.endYear).toBe(2026);
  });

  it('should reject an unexpected unit and a chart without World', () => {
    expect(() =>
      buildWildfireEmissionsData(
        emissionsInput({ metadata: metadata(EMISSIONS_SLUG, { unit: 'kilograms' }) }),
      ),
    ).toThrow('expected "tonnes"');
    expect(() => buildWildfireEmissionsData(emissionsInput({ co2: [] }))).toThrow(
      ProviderDataError,
    );
  });
});
