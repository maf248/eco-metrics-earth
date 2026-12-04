import { PLASTIC_REGIONS } from '../../../../scripts/lib/plastic-pollution-source.mjs';
import {
  buildPlasticDataset,
  hashDataLines,
  headerOf,
} from '../../../../scripts/lib/plastic-pollution-transform.mjs';

import { type Mutate, type Row, plasticFiles } from './plastic-pollution-fixtures';

const RETRIEVED = '2026-12-04';

const build = (mutate?: Mutate): ReturnType<typeof buildPlasticDataset> =>
  buildPlasticDataset({ files: plasticFiles(mutate), retrieved: RETRIEVED });

/** Changes the value of the rows of one flow that match `matches`. */
function change(
  flow: string,
  matches: (row: Row) => boolean,
  update: (value: number) => number,
): Mutate {
  return (key, row) =>
    key === flow && matches(row)
      ? { ...row, OBS_VALUE: String(update(Number(row.OBS_VALUE))) }
      : row;
}

describe('buildPlasticDataset', () => {
  it('should be reproducible: the same input gives identical output', () => {
    expect(JSON.stringify(build())).toBe(JSON.stringify(build()));
  });

  it('should be independent of the order of the rows', () => {
    const files = plasticFiles();
    const [header, ...lines] = files.waste.trimEnd().split('\n');
    const reversed = { ...files, waste: [header, ...lines.reverse()].join('\n') + '\n' };

    expect(buildPlasticDataset({ files: reversed, retrieved: RETRIEVED }).waste).toEqual(
      build().waste,
    );
  });

  it('should list World first and the 15 regions in the identity order', () => {
    const { waste, leakage } = build();

    expect(waste.regions.map(({ id }) => id)).toEqual([
      'world',
      ...PLASTIC_REGIONS.map(({ code }) => code),
    ]);
    expect(leakage.regions).toHaveLength(16);
    expect(leakage.environment.regions[0].id).toBe('world');
  });

  it('should make World the sum of the 15 regions', () => {
    const { waste } = build();
    const [world, ...regions] = waste.regions;

    expect(world.recycled[0]).toBeCloseTo(
      regions.reduce((sum, region) => sum + region.recycled[0], 0),
      3,
    );
  });

  it('should fold littered waste into mismanaged', () => {
    // Canada 2019: MIS 10 and LIT 1; the total is the sum of the five fates (1 + 0.5 + 2 + 10 + 1).
    const values: Record<string, number> = { MIS: 10, LIT: 1, TOTAL: 14.5 };
    const dataset = build((key, row) =>
      key === 'waste' &&
      row.REF_AREA === 'CAN' &&
      row.TIME_PERIOD === '2019' &&
      row.PLASTIC_END_LIFE in values
        ? { ...row, OBS_VALUE: String(values[row.PLASTIC_END_LIFE]) }
        : row,
    );

    expect(dataset.waste.regions.find(({ id }) => id === 'CAN')?.mismanaged.at(-1)).toBe(11);
  });

  it('should read an absent fate as zero when the others add up to the total', () => {
    // Other Africa has no incineration rows at all: its total is then 0.5 lower.
    const dataset = build((key, row) => {
      if (key !== 'waste' || row.REF_AREA !== 'F_O') {
        return row;
      }
      if (row.PLASTIC_END_LIFE === 'INC') {
        return null;
      }
      return row.PLASTIC_END_LIFE === 'TOTAL'
        ? { ...row, OBS_VALUE: String(Number(row.OBS_VALUE) - 0.5) }
        : row;
    });

    expect(dataset.waste.regions.find(({ id }) => id === 'F_O')?.incinerated).toEqual(
      Array.from({ length: 20 }, () => 0),
    );
  });

  it('should throw when an absent fate leaves the total unexplained', () => {
    expect(() =>
      build((key, row) =>
        key === 'waste' && row.REF_AREA === 'F_O' && row.PLASTIC_END_LIFE === 'INC' ? null : row,
      ),
    ).toThrow(/F_O 2000: the fates add up/);
  });

  it('should keep the dates and a hash of the sorted data lines per flow', () => {
    const files = plasticFiles();
    const { sources, retrieved, lastUpdated } = build();

    expect(retrieved).toBe(RETRIEVED);
    expect(lastUpdated).toBe('2024-07-26');
    expect(sources.map(({ key }) => key)).toEqual([
      'use',
      'waste',
      'leakage',
      'useProjection',
      'wasteProjection',
      'leakageProjection',
    ]);
    expect(sources[0].contentHash).toBe(hashDataLines(files.use));
    expect(headerOf(`${'\ufeff'}a,b\r\n1,2`)).toBe('a,b');
  });

  it('should round to three decimals', () => {
    const { plasticsUse } = build();

    expect(
      plasticsUse.use.every((value) => Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-6),
    ).toBe(true);
  });

  describe('failures', () => {
    it('should name the flow and 2060 when a projection World row is 10% off', () => {
      expect(() =>
        build(
          change(
            'wasteProjection',
            (row) =>
              row.REF_AREA === 'W' &&
              row.PLASTIC_END_LIFE === 'TOTAL' &&
              row.SCENARIO === 'CENTRAL_BASELINE' &&
              row.TIME_PERIOD === '2060',
            (value) => value * 1.1,
          ),
        ),
      ).toThrow(/DSD_PW_P@DF_PW_P.* 2060/);
    });

    it('should name the flow when the use by application does not match the regions', () => {
      expect(() =>
        build(
          change(
            'use',
            (row) =>
              row.MEASURE === 'PU_TYPE' &&
              row.PLASTIC_TYPE === 'TOTAL' &&
              row.TIME_PERIOD === '2000',
            (value) => value * 1.2,
          ),
        ),
      ).toThrow(/DSD_PU@DF_PU.* 2000/);
    });

    it('should throw naming an unknown region', () => {
      expect(() =>
        build((key, row) =>
          key === 'waste' && row.REF_AREA === 'CAN' ? { ...row, REF_AREA: 'ATLANTIS' } : row,
        ),
      ).toThrow(/ATLANTIS/);
    });

    it('should throw naming the flow when the header lost a column', () => {
      const files = plasticFiles();
      const [header, ...rest] = files.leakage.split('\n');
      const cut = [header.replace(',DECIMALS,Decimals', ''), ...rest].join('\n');

      expect(() =>
        buildPlasticDataset({ files: { ...files, leakage: cut }, retrieved: RETRIEVED }),
      ).toThrow(/DSD_PL@DF_PL: the header/);
    });

    it('should throw when a value is not a finite number', () => {
      expect(() =>
        build((key, row) =>
          key === 'leakage' && row.REF_AREA === 'USA' && row.TIME_PERIOD === '2005'
            ? { ...row, OBS_VALUE: 'n/a' }
            : row,
        ),
      ).toThrow(/DSD_PL@DF_PL USA 2005.*not a finite number/);
    });

    it('should throw naming the year when a series is not contiguous', () => {
      expect(() =>
        build((key, row) =>
          key === 'leakage' &&
          row.REF_AREA === 'CHN' &&
          row.PLASTIC_WATER === 'TRANSPORT_TO_OCEANS' &&
          row.TIME_PERIOD === '2010'
            ? null
            : row,
        ),
      ).toThrow(/CHN.* 2010.*not contiguous/);
    });

    it('should throw when the fates do not add up to the total', () => {
      expect(() =>
        build(
          change(
            'waste',
            (row) =>
              row.REF_AREA === 'IND' &&
              row.PLASTIC_END_LIFE === 'LAN' &&
              row.TIME_PERIOD === '2012',
            (value) => value + 1,
          ),
        ),
      ).toThrow(/DSD_PW@DF_PW IND 2012: the fates add up/);
    });

    it('should throw when a flow has no rows', () => {
      const files = plasticFiles();
      const header = files.useProjection.split('\n')[0];

      expect(() =>
        buildPlasticDataset({
          files: { ...files, useProjection: `${header}\n` },
          retrieved: RETRIEVED,
        }),
      ).toThrow(/DSD_PU_P@DF_PU_P: the dataflow has no rows/);
    });

    it('should throw when a flow is missing', () => {
      const files = plasticFiles();
      delete (files as Record<string, unknown>).use;

      expect(() => buildPlasticDataset({ files, retrieved: RETRIEVED })).toThrow(/DSD_PU@DF_PU/);
    });
  });
});
