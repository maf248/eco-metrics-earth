import {
  PLASTIC_APPLICATIONS,
  PLASTIC_DATAFLOWS,
  PLASTIC_REGIONS,
  PLASTIC_SCENARIOS,
  type PlasticDataflow,
} from '../../../../scripts/lib/plastic-pollution-source.mjs';
import { hashDataLines } from '../../../../scripts/lib/plastic-pollution-transform.mjs';

/** One CSV row: code columns by header name; every other column is filled with `x`. */
export type Row = Record<string, string>;

/** Returns the row to keep (possibly changed) or `null` to drop it. */
export type Mutate = (flowKey: PlasticDataflow['key'], row: Row) => Row | null;

const REGION_CODES = PLASTIC_REGIONS.map(({ code }) => code);
const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

function quote(cell: string): string {
  return /[",]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
}

/** Rows of the six flows, consistent by construction (regions add up to World, fates to totals). */
function buildRows(): Record<PlasticDataflow['key'], Row[]> {
  const rows: Record<PlasticDataflow['key'], Row[]> = {
    use: [],
    waste: [],
    leakage: [],
    useProjection: [],
    wasteProjection: [],
    leakageProjection: [],
  };
  const put = (key: PlasticDataflow['key'], row: Row, year: number, value: number): void => {
    rows[key].push({ ...row, TIME_PERIOD: String(year), OBS_VALUE: String(value) });
  };

  // Plastics use 1990 to 2019: region i uses i + 0.1 * (year - 1990).
  for (const year of range(1990, 2019)) {
    const regional = REGION_CODES.map((_, index) => index + 1 + 0.1 * (year - 1990));
    const total = sum(regional);
    REGION_CODES.forEach((code, index) =>
      put(
        'use',
        { MEASURE: 'PU_REGION', REF_AREA: code, PLASTIC_APP: '_Z', PLASTIC_TYPE: '_Z' },
        year,
        regional[index],
      ),
    );
    const world = { REF_AREA: 'W', PLASTIC_APP: '_Z' };
    put('use', { ...world, MEASURE: 'PU_TYPE', PLASTIC_TYPE: 'TOTAL' }, year, total);
    put('use', { ...world, MEASURE: 'PU_TYPE', PLASTIC_TYPE: 'PRIMARY' }, year, total * 0.9);
    put('use', { ...world, MEASURE: 'PU_TYPE', PLASTIC_TYPE: 'SECONDARY' }, year, total * 0.1);
    put(
      'use',
      { ...world, MEASURE: 'PU_APP', PLASTIC_APP: 'TOTAL', PLASTIC_TYPE: '_Z' },
      year,
      total,
    );
    for (const { code } of PLASTIC_APPLICATIONS) {
      put(
        'use',
        { ...world, MEASURE: 'PU_APP', PLASTIC_APP: code, PLASTIC_TYPE: '_Z' },
        year,
        total / PLASTIC_APPLICATIONS.length,
      );
    }
  }

  // Waste 2000 to 2019: the fates of region i add up to its total.
  for (const year of range(2000, 2019)) {
    REGION_CODES.forEach((code, index) => {
      const fates = { REC: 1 + index * 0.1, INC: 0.5, LAN: 2, MIS: 1.5, LIT: 0.25 };
      const base = { MEASURE: 'PW_EL_REGION', REF_AREA: code, PLASTIC_RECYCLING: '_Z' };
      for (const [fate, value] of Object.entries(fates)) {
        put('waste', { ...base, PLASTIC_END_LIFE: fate }, year, value);
      }
      put('waste', { ...base, PLASTIC_END_LIFE: 'TOTAL' }, year, sum(Object.values(fates)));
    });
  }

  // Aquatic leakage 2000 to 2019 (and one series of the narrower measure that is not used).
  for (const year of range(2000, 2019)) {
    REGION_CODES.forEach((code, index) => {
      const base = { MEASURE: 'PL_AQ_O', REF_AREA: code, MISMANAGED_LITTERED_PLASTIC: '_Z' };
      [
        'PLAS_LEAKAGE_FROM_MIS_W_AND_L',
        'TRANSPORT_TO_OCEANS',
        'ACCUMULATED_STOCK_IN_RIVERS',
        'ACCUMULATED_STOCK_IN_OCEANS',
      ].forEach((water, position) =>
        put(
          'leakage',
          { ...base, PLASTIC_WATER: water },
          year,
          (index + 1) * (position + 1) * 0.01 + (year - 2000) * 0.001,
        ),
      );
      put(
        'leakage',
        {
          MEASURE: 'PL_MLW',
          REF_AREA: code,
          PLASTIC_WATER: '_Z',
          MISMANAGED_LITTERED_PLASTIC: 'TOTAL',
        },
        year,
        0.5,
      );
    });
  }

  // Projections 2019 to 2060: World per scenario, regions for the Baseline only.
  for (const year of range(2019, 2060)) {
    const step = year - 2019;
    const regionalUse = REGION_CODES.map((_, index) => index + 1 + step);
    const regionalWaste = REGION_CODES.map((_, index) => 2 + index * 0.5 + step);
    const regionalMacro = REGION_CODES.map((_, index) => 0.5 + index * 0.1 + step * 0.05);
    const regionalMicro = REGION_CODES.map((_, index) => 0.1 + index * 0.01 + step * 0.01);

    REGION_CODES.forEach((code, index) => {
      put(
        'useProjection',
        {
          MEASURE: 'PU_REGION_PROJECTION',
          REF_AREA: code,
          PLASTIC_POLYMER: '_Z',
          PLASTIC_APP: '_Z',
          PLASTIC_TYPE: '_Z',
          SCENARIO: 'CENTRAL_BASELINE',
        },
        year,
        regionalUse[index],
      );
      put(
        'wasteProjection',
        {
          MEASURE: 'PW_EL_REGION_PROJECTION',
          REF_AREA: code,
          PLASTIC_END_LIFE: 'TOTAL',
          SCENARIO: 'CENTRAL_BASELINE',
        },
        year,
        regionalWaste[index],
      );
      const leakage = {
        MEASURE: 'PL_REGION_PROJECTION',
        REF_AREA: code,
        PLASTIC_WATER: '_Z',
        SCENARIO: 'CENTRAL_BASELINE',
      };
      put(
        'leakageProjection',
        { ...leakage, PLASTIC_CATEGORY: 'MACROPLASTICS' },
        year,
        regionalMacro[index],
      );
      put(
        'leakageProjection',
        { ...leakage, PLASTIC_CATEGORY: 'MICROPLASTICS' },
        year,
        regionalMicro[index],
      );
      put(
        'leakageProjection',
        { ...leakage, PLASTIC_CATEGORY: 'TOTAL' },
        year,
        regionalMacro[index] + regionalMicro[index],
      );
    });

    PLASTIC_SCENARIOS.forEach(({ code }, position) => {
      const factor = 1 - position * 0.1;
      const useTotal = sum(regionalUse) * factor;
      const wasteTotal = sum(regionalWaste) * factor;
      const macro = sum(regionalMacro) * factor;
      const micro = sum(regionalMicro) * factor;
      const scenario = { REF_AREA: 'W', SCENARIO: code };

      put(
        'useProjection',
        {
          ...scenario,
          MEASURE: 'PU_TYPE_PROJECTION',
          PLASTIC_POLYMER: '_Z',
          PLASTIC_APP: '_Z',
          PLASTIC_TYPE: 'TOTAL',
        },
        year,
        useTotal,
      );
      const fates = { REC: 0.1, INC: 0.2, LAN: 0.4, MIS: 0.3 };
      for (const [fate, share] of Object.entries(fates)) {
        put(
          'wasteProjection',
          { ...scenario, MEASURE: 'PW_EL_PROJECTION', PLASTIC_END_LIFE: fate },
          year,
          wasteTotal * share,
        );
      }
      put(
        'wasteProjection',
        { ...scenario, MEASURE: 'PW_EL_PROJECTION', PLASTIC_END_LIFE: 'TOTAL' },
        year,
        wasteTotal,
      );
      const leakage = { ...scenario, MEASURE: 'PL_PROJECTION', PLASTIC_WATER: '_Z' };
      put('leakageProjection', { ...leakage, PLASTIC_CATEGORY: 'MACROPLASTICS' }, year, macro);
      put('leakageProjection', { ...leakage, PLASTIC_CATEGORY: 'MICROPLASTICS' }, year, micro);
      put('leakageProjection', { ...leakage, PLASTIC_CATEGORY: 'TOTAL' }, year, macro + micro);
      put(
        'leakageProjection',
        {
          ...scenario,
          MEASURE: 'PL_AQ_O_PROJECTION',
          PLASTIC_CATEGORY: '_Z',
          PLASTIC_WATER: 'ACCUMULATED_STOCK_IN_OCEANS',
        },
        year,
        30 + step * factor,
      );
    });
  }

  return rows;
}

/** The six flows as CSV text with the real headers, optionally changing or dropping rows. */
export function plasticFiles(mutate?: Mutate): Record<PlasticDataflow['key'], string> {
  const rows = buildRows();

  return Object.fromEntries(
    PLASTIC_DATAFLOWS.map(({ key, header }) => {
      const names = header.split(',');
      const lines = rows[key]
        .map((row) => (mutate ? mutate(key, row) : row))
        .filter((row): row is Row => row !== null)
        .map((row) => names.map((name) => quote(row[name] ?? 'x')).join(','));
      return [key, [header, ...lines].join('\n') + '\n'];
    }),
  ) as Record<PlasticDataflow['key'], string>;
}

/** The identity of the synthetic flows: their real headers and the hashes of the given files. */
export function identityOf(files: Record<string, string>): PlasticDataflow[] {
  return PLASTIC_DATAFLOWS.map((flow) => ({
    ...flow,
    contentHash: hashDataLines(files[flow.key]),
  }));
}
