import { readFileSync } from 'fs';
import { join } from 'path';

import type { FaostatFile } from '../../src/modules/providers/faostat/faostat-client.service';
import { readFaostatZip } from '../../src/modules/providers/faostat/faostat-zip';
import { FAOSTAT_ZIP_FILE } from '../../src/modules/providers/faostat/faostat.constants';
import { buildForestCompositionData } from '../../src/modules/reforestation/forest-composition.service';

import { FIXTURE_ZIP_LIMITS } from './helpers';

const ZIP = new Uint8Array(
  readFileSync(join(__dirname, '..', 'providers', 'faostat', 'fixtures', FAOSTAT_ZIP_FILE)),
);

function file(overrides: Partial<FaostatFile> = {}): FaostatFile {
  return {
    rows: readFaostatZip(ZIP, FIXTURE_ZIP_LIMITS),
    lastModified: '2026-10-02T08:15:20.000Z',
    retrievedAt: '2026-12-06T10:00:00.000Z',
    ...overrides,
  };
}

describe('buildForestCompositionData', () => {
  it('should put World first, every array one item per year, values in whole hectares', () => {
    const { data } = buildForestCompositionData(file());
    const world = data.entities[0];

    expect(world.code).toBe('OWID_WRL');
    expect(data.startYear).toBe(1990);
    expect(data.endYear).toBe(2025);
    expect(data.unit).toBe('hectares');
    for (const { planted, natural } of data.entities) {
      expect(planted).toHaveLength(36);
      expect(natural).toHaveLength(36);
    }
    expect(world.planted[35]).toBe(314351610);
    expect(world.natural[35]).toBe(3823887920);
    expect(world.planted[0]).toBe(191684030);
  });

  it('should list the countries by the names of the site after World', () => {
    const { data } = buildForestCompositionData(file());
    const names = data.entities.slice(1).map(({ name }) => name);

    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
    expect(data.entities.find(({ code }) => code === 'CHN')?.name).toBe('China');
    expect(data.entities.find(({ code }) => code === 'CHN')?.iso2).toBe('CN');
  });

  it('should hold null in both arrays when only one component has a value', () => {
    const rows = readFaostatZip(ZIP, FIXTURE_ZIP_LIMITS);
    const world = rows.entities.find(({ code }) => code === 'OWID_WRL');
    delete world?.natural[2000];

    const { data } = buildForestCompositionData(file({ rows }));

    expect(data.entities[0].planted[10]).toBeNull();
    expect(data.entities[0].natural[10]).toBeNull();
    expect(data.entities[0].planted[11]).not.toBeNull();
  });

  it('should use the Last-Modified time as the update time, or the download time without it', () => {
    const withHeader = buildForestCompositionData(file());
    const without = buildForestCompositionData(file({ lastModified: undefined }));

    expect(withHeader.lastUpdated).toBe('2026-10-02T08:15:20.000Z');
    expect(withHeader.data.dataset.version).toBe('2026-10-02');
    expect(without.lastUpdated).toBe('2026-12-06T10:00:00.000Z');
    expect(without.data.dataset.version).toBe('2026-12-06');
  });

  it('should carry neither primary forest nor forest land', () => {
    const { data } = buildForestCompositionData(file());

    expect(Object.keys(data.entities[0]).sort()).toEqual(
      ['code', 'iso2', 'name', 'natural', 'planted'].sort(),
    );
  });

  it('should throw without a World', () => {
    const rows = readFaostatZip(ZIP, FIXTURE_ZIP_LIMITS);
    rows.entities = rows.entities.filter(({ code }) => code !== 'OWID_WRL');

    expect(() => buildForestCompositionData(file({ rows }))).toThrow(/no World/);
  });
});
