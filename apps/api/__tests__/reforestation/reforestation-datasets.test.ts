import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import type { ApiResponse } from '@eco-metrics/shared';

import { MANGROVES_SOURCE } from '../../../../scripts/lib/mangroves-source.mjs';
import {
  EXPECTED_NET_GAIN_COUNTRIES,
  NET_TOLERANCE,
  REFORESTATION_SOURCE,
} from '../../../../scripts/lib/reforestation-source.mjs';
import {
  DEFAULT_REFORESTATION_DATA_DIR,
  ReforestationDatasetsService,
} from '../../src/modules/reforestation/reforestation-datasets.service';
import {
  countNetGainCountries,
  loadReforestationFiles,
} from '../../src/modules/reforestation/reforestation-datasets.validation';
import {
  MANGROVES_ORIGIN,
  POTAPOV_EXPECTED_NET_GAIN_COUNTRIES,
  POTAPOV_NET_TOLERANCE,
  POTAPOV_ORIGIN,
} from '../../src/modules/reforestation/reforestation.constants';

/** The parts of each file the tests edit. */
interface CitedJson {
  fra: { origin: { disclaimer?: string } };
  carbon: { origin: { citation?: string } };
  trees: { origin: { citation: string } };
  pledges: { documentedMillionHectares: unknown };
}
interface PotapovJson {
  countries: { code: string; gain: number; loss: number; net: number; extent2000: number }[];
  netGainCountries: number;
}
interface MangrovesJson {
  entities: { code: string; extent: (number | null)[] }[];
}

function dataOf<T>(response: ApiResponse<T>): T {
  if (!response.success) {
    throw new Error('expected a success envelope');
  }
  return response.data;
}

let directory: string;

/** A copy of the bundled folder where `change` edits one file, so the real files stay intact. */
function dataDirWith<T>(file: string, change: (value: T) => void): string {
  const path = join(directory, file);
  const value = JSON.parse(readFileSync(path, 'utf8')) as T;
  change(value);
  writeFileSync(path, JSON.stringify(value));
  return directory;
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'reforestation-'));
  cpSync(DEFAULT_REFORESTATION_DATA_DIR, directory, { recursive: true });
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

describe('the bundled reforestation files', () => {
  it('should load and validate the three real files', () => {
    const { cited, potapov, mangroves } = loadReforestationFiles(DEFAULT_REFORESTATION_DATA_DIR);

    expect(cited.pledges.documentedMillionHectares).toBe(252);
    expect(potapov.netGainCountries).toBe(countNetGainCountries(potapov.countries));
    expect(mangroves.entities[0].code).toBe('OWID_WRL');
  });

  it('should fail when a file is missing', () => {
    rmSync(join(directory, 'reforestation-potapov.json'));

    expect(() => loadReforestationFiles(directory)).toThrow(/reforestation-potapov/);
  });

  it('should fail on a cited figure without a citation', () => {
    const dir = dataDirWith<CitedJson>('reforestation-cited-figures.json', (value) => {
      delete value.carbon.origin.citation;
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/carbon.origin.citation/);
  });

  it('should fail on the cited FAO figures without the FAO disclaimer', () => {
    const dir = dataDirWith<CitedJson>('reforestation-cited-figures.json', (value) => {
      delete value.fra.origin.disclaimer;
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/fra.origin.disclaimer/);
  });

  it('should fail on a citation without the year in parentheses', () => {
    const dir = dataDirWith<CitedJson>('reforestation-cited-figures.json', (value) => {
      value.trees.origin.citation = 'Crowther et al. 2015. Mapping tree density.';
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/year in parentheses/);
  });

  it('should fail on a non-finite cited number', () => {
    const dir = dataDirWith<CitedJson>('reforestation-cited-figures.json', (value) => {
      value.pledges.documentedMillionHectares = 'many';
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/documentedMillionHectares/);
  });

  it('should fail on a Potapov code outside the allowlist', () => {
    const dir = dataDirWith<PotapovJson>('reforestation-potapov.json', (value) => {
      value.countries[0].code = 'XXX';
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/allowlist/);
  });

  it('should fail when the recorded net-gain count differs from the countries', () => {
    const dir = dataDirWith<PotapovJson>('reforestation-potapov.json', (value) => {
      value.netGainCountries += 1;
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/netGainCountries/);
  });

  it('should fail when the net-gain count differs from the recorded expectation', () => {
    const dir = dataDirWith<PotapovJson>('reforestation-potapov.json', (value) => {
      const index = value.countries.findIndex(
        ({ extent2000, net }) => extent2000 >= 100_000 && net > 0,
      );
      value.countries.splice(index, 1);
      value.netGainCountries -= 1;
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/recorded count is 43/);
  });

  it('should fail when a country net is not gain minus loss', () => {
    const dir = dataDirWith<PotapovJson>('reforestation-potapov.json', (value) => {
      value.countries[0].net = value.countries[0].gain - value.countries[0].loss + 1_000_000_000;
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/not gain minus loss/);
  });

  it('should fail on a mangroves code outside the allowlist', () => {
    const dir = dataDirWith<MangrovesJson>('reforestation-mangroves.json', (value) => {
      value.entities[1].code = 'XXX';
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/allowed country/);
  });

  it('should fail when a mangrove array differs in length from the years', () => {
    const dir = dataDirWith<MangrovesJson>('reforestation-mangroves.json', (value) => {
      value.entities[1].extent.pop();
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/extent/);
  });

  it('should fail on a non-finite mangrove number', () => {
    const dir = dataDirWith<MangrovesJson>('reforestation-mangroves.json', (value) => {
      value.entities[1].extent[3] = null;
    });

    expect(() => loadReforestationFiles(dir)).toThrow(/extent/);
  });

  it('should count a net-gain country only with 100,000 ha in 2000 and a net gain', () => {
    const base = { code: 'AAA', name: 'A', gain: 0, loss: 0 };

    expect(
      countNetGainCountries([
        { ...base, extent2000: 99_999, net: 500 },
        { ...base, extent2000: 100_000, net: 0 },
        { ...base, extent2000: 100_000, net: -5 },
        { ...base, extent2000: 100_000, net: 1 },
      ]),
    ).toBe(1);
  });
});

describe('ReforestationDatasetsService', () => {
  const service = () => new ReforestationDatasetsService(DEFAULT_REFORESTATION_DATA_DIR);

  it('should serve the mangroves with World first, the site names and the retrieval date', () => {
    const response = service().getMangroves();
    const data = dataOf(response);

    expect(data.entities[0].code).toBe('OWID_WRL');
    expect(data.unit).toBe('square kilometres');
    expect(data.entities.find(({ code }) => code === 'MEX')?.name).toBe('Mexico');
    expect(data.entities.map(({ name }) => name)).not.toContain('México');
    expect(data.restoration).toEqual(
      expect.objectContaining({ restorableHectares: expect.any(Number) }),
    );
    expect(response.meta?.source.lastUpdated).toBe('2026-12-06');
    expect(response.meta).not.toHaveProperty('stale');
  });

  it('should serve restoration with no regional, marine or freshwater value', () => {
    const data = dataOf(service().getRestoration());

    expect(data.pledges).toEqual(
      expect.objectContaining({
        documentedMillionHectares: 252,
        documentedCountries: 149,
        pledgedMillionHectares: 1000,
        reportDate: '2026-10-29',
      }),
    );
    expect(data.pledges.largestCountry).toEqual({
      name: 'China',
      code: 'CHN',
      millionHectares: 127.4,
    });
    expect(JSON.stringify(data.pledges)).not.toMatch(/marine|freshwater|region/i);
    expect(data.treeCoverChange.origin.producer).toBe('Potapov et al.');
  });

  it('should list the three datasets, licensing only the open works', () => {
    const sources = service().getDataSources();
    const cited = sources.find(({ source }) => source.id === 'reforestation-cited-figures');
    const publications = cited?.kind === 'dataset' ? cited.source.publications : [];

    expect(sources.map(({ source }) => source.id)).toEqual([
      'reforestation-potapov',
      'reforestation-mangroves',
      'reforestation-cited-figures',
    ]);
    expect(publications).toHaveLength(7);
    expect(publications.filter(({ license }) => license).map(({ citation }) => citation)).toEqual([
      expect.stringContaining('Global Forest Resources Assessment 2025'),
    ]);
  });

  it('should throw when the module data fails to load', () => {
    rmSync(join(directory, 'reforestation-mangroves.json'));

    expect(() => new ReforestationDatasetsService(directory)).toThrow(/reforestation-mangroves/);
  });
});

describe('origins mirrored from the generator sources', () => {
  it('should equal the Potapov source identity', () => {
    expect(POTAPOV_ORIGIN.citation).toBe(REFORESTATION_SOURCE.citation);
    expect(POTAPOV_ORIGIN.url).toBe(REFORESTATION_SOURCE.doiUrl);
    expect(POTAPOV_ORIGIN.notice).toBe(REFORESTATION_SOURCE.credit);
    expect(POTAPOV_ORIGIN.license).toEqual(REFORESTATION_SOURCE.license);
  });

  it('should equal the Potapov expectations of the generator', () => {
    expect(POTAPOV_EXPECTED_NET_GAIN_COUNTRIES).toBe(EXPECTED_NET_GAIN_COUNTRIES);
    expect(POTAPOV_NET_TOLERANCE).toBe(NET_TOLERANCE);
  });

  it('should equal the mangroves source identity', () => {
    expect(MANGROVES_ORIGIN.citation).toBe(MANGROVES_SOURCE.citation);
    expect(MANGROVES_ORIGIN.url).toBe(MANGROVES_SOURCE.doiUrl);
    expect(MANGROVES_ORIGIN.notice).toBe(MANGROVES_SOURCE.credit);
    expect(MANGROVES_ORIGIN.title).toBe(MANGROVES_SOURCE.title);
  });
});
