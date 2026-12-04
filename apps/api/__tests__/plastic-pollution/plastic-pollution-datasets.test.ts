import { readFileSync } from 'fs';
import { join } from 'path';

import type { ApiResponse, StaticDataSource } from '@eco-metrics/shared';

import type { DataSourceContribution } from '../../src/modules/data-sources/data-source-contributor';
import { PlasticPollutionDatasetsService } from '../../src/modules/plastic-pollution/plastic-pollution-datasets.service';
import {
  parseCitedFigures,
  parseOecdFile,
} from '../../src/modules/plastic-pollution/plastic-pollution-datasets.validation';
import {
  PLASTIC_APPLICATIONS,
  PLASTIC_REGION_NAMES,
  PLASTIC_SCENARIO_NAMES,
} from '../../src/modules/plastic-pollution/plastic-pollution.constants';

const DATA = join(__dirname, '..', '..', 'src', 'modules', 'plastic-pollution', 'data');

function load(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(DATA, file), 'utf8'));
}

type OecdFile = ReturnType<typeof parseOecdFile>;

/** A deep copy, typed as the parsed file by default, to break one field at a time. */
function clone<T = OecdFile>(value: unknown): T {
  return JSON.parse(JSON.stringify(value));
}

function served<T>(response: ApiResponse<T>) {
  if (!response.success) throw new Error(response.error);
  return response;
}

function staticSource(entry: DataSourceContribution | undefined): StaticDataSource {
  if (entry?.kind !== 'dataset') throw new Error('expected a static dataset entry');
  return entry.source;
}

describe('bundled OECD file', () => {
  const file = load('plastic-pollution-oecd.json');

  it('should pass the validation as committed', () => {
    expect(() => parseOecdFile(file)).not.toThrow();
  });

  it('should reject a series of the wrong length', () => {
    const broken = clone(file);
    broken.plasticsUse.use.pop();

    expect(() => parseOecdFile(broken)).toThrow(/plasticsUse.use/);
  });

  it('should reject a non-finite number', () => {
    const broken = clone(file);
    broken.waste.regions[1].recycled[3] = Number.NaN;

    expect(() => parseOecdFile(JSON.parse(JSON.stringify(broken)))).toThrow(/recycled/);
  });

  it('should reject an unknown region', () => {
    const broken = clone(file);
    broken.leakage.regions[2].id = 'XXX';

    expect(() => parseOecdFile(broken)).toThrow(/leakage.regions/);
  });

  it('should reject a funnel that does not decrease', () => {
    const broken = clone(file);
    broken.leakage.environment.regions[0].macro = 1000;

    expect(() => parseOecdFile(broken)).toThrow(/funnel of world/);
  });

  it('should reject macro plus micro far from the Baseline leakage', () => {
    const broken = clone(file);
    broken.leakage.environment.regions[0].micro += 1;

    expect(() => parseOecdFile(broken)).toThrow(/differs from the Baseline/);
  });

  it('should not carry the historical mismanaged-and-littered leakage series', () => {
    expect(JSON.stringify(file)).not.toContain('PL_MLW');
  });

  it('should name every region, scenario and application', () => {
    const parsed = parseOecdFile(file);

    expect(parsed.waste.regions.every(({ id }) => PLASTIC_REGION_NAMES[id])).toBe(true);
    expect(
      parsed.outlook.scenarios.map(({ id }) => PLASTIC_SCENARIO_NAMES[id as 'baseline']),
    ).toEqual(['Baseline', 'Regional Action', 'Global Ambition']);
    expect(parsed.plasticsUse.applications.map(({ id }) => id)).toEqual(
      PLASTIC_APPLICATIONS.map(({ id }) => id),
    );
  });
});

describe('cited figures', () => {
  const file = load('plastic-pollution-cited-figures.json');

  it('should pass the validation as committed', () => {
    expect(parseCitedFigures(file)).toMatchObject({
      garbagePatch: { massTonnes: 79000, areaKm2: 1600000 },
      floatingPlastic: { massTonnes: 3200000, year: 2020 },
      openBurningShare: 0.57,
    });
  });

  it('should reject a range that does not enclose the mass', () => {
    const broken = clone<{ garbagePatch: { rangeTonnes: number[] } }>(file);
    broken.garbagePatch.rangeTonnes = [80000, 90000];

    expect(() => parseCitedFigures(broken)).toThrow(/enclose/);
  });

  it('should reject a share outside 0 to 1', () => {
    expect(() => parseCitedFigures({ ...file, openBurningShare: 57 })).toThrow(/openBurningShare/);
  });

  it('should reject a missing figure', () => {
    expect(() => parseCitedFigures({ ...file, floatingPlastic: undefined })).toThrow(
      /floatingPlastic/,
    );
  });
});

describe('PlasticPollutionDatasetsService', () => {
  const service = new PlasticPollutionDatasetsService();

  it('should list the three static entries in the catalog', () => {
    const entries = service.getDataSources();
    const [oecd, patch, floating] = entries.map(staticSource);

    expect(entries.every(({ kind }) => kind === 'dataset')).toBe(true);
    expect(oecd).toMatchObject({ id: 'plastic-pollution-oecd', categories: ['plastic-pollution'] });
    expect(oecd.publications).toHaveLength(2);
    expect(
      oecd.publications.every(
        ({ publishedYear, entryCount }) => publishedYear === 2022 && entryCount === 15,
      ),
    ).toBe(true);
    expect(oecd.publications[0].license).toEqual({
      name: 'CC BY 4.0',
      url: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(patch.id).toBe('plastic-pollution-great-pacific-garbage-patch');
    expect(patch.publications[0].publishedYear).toBe(2018);
    expect(floating.id).toBe('plastic-pollution-floating-plastic');
    expect(floating.publications[0].publishedYear).toBe(2023);
  });

  it('should stamp the envelope with the OECD release and the retrieval day', () => {
    const { meta } = served(service.getOutlook());

    expect(meta?.source).toMatchObject({ provider: 'OECD', lastUpdated: '2024-07-26' });
    expect(meta?.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/);
    expect(meta).not.toHaveProperty('stale');
  });

  it('should serve the headline figures of the design', () => {
    const { data: use } = served(service.getPlasticsUse());
    const { data: waste } = served(service.getWaste());
    const { data: outlook } = served(service.getOutlook());
    const { data: leakage } = served(service.getLeakage());

    expect(use.world.use.at(-1)).toBe(459.746);
    expect(use.applications).toHaveLength(13);
    expect(waste.regions).toHaveLength(16);
    expect(waste.regions[0].id).toBe('world');
    expect(outlook.scenarios.map(({ use: values }) => values.at(-1))).toEqual([
      1230.627, 1018.09, 827.145,
    ]);
    expect(leakage.environment.regions[0].macro).toBeCloseTo(19.377, 3);
    expect(leakage.garbagePatch.origin.producer).toContain('Lebreton');
  });
});
