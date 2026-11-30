import { PM25_SOURCE_IDS } from '@eco-metrics/shared';

import {
  buildExposure,
  buildLifeExpectancy,
  buildSources,
  parseCsv,
  placeNames,
  SOURCE_GROUPS,
} from '../../../../scripts/lib/air-quality-transform.mjs';

const RETRIEVED = '2026-11-30';

const context = {
  names: new Map([
    ['ARG', 'Argentina'],
    ['CZE', 'Czechia'],
    ['OWID_KOS', 'Kosovo'],
    ['OWID_WRL', 'World'],
  ]),
  crosswalk: new Map([
    ['ARG', 'AR'],
    ['CZE', 'CZ'],
  ]),
  retrieved: RETRIEVED,
};

describe('parseCsv', () => {
  it('should read quoted cells, a byte order mark and Windows line ends', () => {
    expect(parseCsv('﻿name,value\r\n"Bonaire, ""Saba""",1\r\n\r\nPeru,\r\n')).toEqual([
      { name: 'Bonaire, "Saba"', value: '1' },
      { name: 'Peru', value: '' },
    ]);
  });
});

describe('placeNames', () => {
  it('should map codes to names, leaving out entities without a code', () => {
    expect(placeNames('entity,code,year\nPeru,PER,2020\nAsia,,2020\n')).toEqual(
      new Map([['PER', 'Peru']]),
    );
  });

  it('should reject a file without the expected columns', () => {
    expect(() => placeNames('name,code\nPeru,PER\n')).toThrow('missing the columns: entity');
  });
});

describe('buildLifeExpectancy', () => {
  const header = 'iso_alpha3,population,year,llpp_who';
  const build = (...rows: string[]): ReturnType<typeof buildLifeExpectancy> =>
    buildLifeExpectancy({ ...context, csv: [header, ...rows].join('\n') });

  it('should weight the World by population and keep a missing year as null', () => {
    const dataset = build(
      'CZE,300,2000,1.004',
      'CZE,300,2001,NA',
      'ARG,100,2000,0.2',
      'ARG,100,2001,0',
    );

    expect(dataset).toMatchObject({ retrieved: RETRIEVED, startYear: 2000, endYear: 2001 });
    expect(dataset.entities).toEqual([
      { code: 'OWID_WRL', iso2: null, name: 'World', population: 400, yearsLost: [0.8, 0] },
      { code: 'ARG', iso2: 'AR', name: 'Argentina', population: 100, yearsLost: [0.2, 0] },
      { code: 'CZE', iso2: 'CZ', name: 'Czechia', population: 300, yearsLost: [1, null] },
    ]);
  });

  it('should count unlisted places in the World only and skip places without people', () => {
    const { entities } = build('XAD,50,2000,2', 'XKO,50,2000,1', 'ARG,0,2000,9', 'ARG,NA,2000,9');

    expect(entities).toEqual([
      { code: 'OWID_WRL', iso2: null, name: 'World', population: 100, yearsLost: [1.5] },
      { code: 'OWID_KOS', iso2: 'XK', name: 'Kosovo', population: 50, yearsLost: [1] },
    ]);
  });

  it('should reject a population that changes and a cell that is not a number', () => {
    expect(() => build('ARG,1,2000,1', 'ARG,2,2001,1')).toThrow('population changes');
    expect(() => build('ARG,1,2000,n/a')).toThrow('Unexpected number "n/a"');
  });
});

describe('buildExposure', () => {
  const header =
    'Region,Year,Total Population [million people],% pop >= 5 ug/m3 [%],% pop >= 35 ug/m3 [%]';
  const build = (...rows: string[]): ReturnType<typeof buildExposure> =>
    buildExposure({ csv: [header, ...rows].join('\n'), retrieved: RETRIEVED });

  it('should weight the regional shares by population', () => {
    expect(build('A,2000,30,100,50', 'B,2000,10,80,10', 'A,2001,1,90,0')).toMatchObject({
      startYear: 2000,
      endYear: 2001,
      aboveGuideline: [95, 90],
      aboveExtreme: [40, 0],
    });
  });

  it('should reject a year without population', () => {
    expect(() => build('A,2000,30,100,50', 'A,2002,30,100,50')).toThrow('without population');
  });

  it('should reject a blank population or share instead of reading it as zero', () => {
    expect(() => build('A,2000,30,,50')).toThrow('A, 2000: a blank');
    expect(() => build('A,2000,30,100,')).toThrow('A, 2000: a blank');
    expect(() => build('A,2000,,100,50')).toThrow('A, 2000: a blank');
  });
});

describe('buildSources', () => {
  const columns = Object.values(SOURCE_GROUPS).flat();
  const header = ['Country Name', ...columns.map((c) => `${c} Contribution (%)`), 'GBD2019 CRF'];
  const row = (
    name: string,
    values: Record<string, number>,
    deaths: string | number = 1,
  ): (string | number)[] => [name, ...columns.map((c) => values[c] ?? 0), deaths];
  const balanced = { Agriculture: 60, 'Road Transport': 25, 'NonRoad Transport': 15 };
  const build = (...rows: (string | number)[][]): ReturnType<typeof buildSources> =>
    buildSources({ ...context, rows: [['title'], header, ...rows] });

  it('should group the columns under the shared ids', () => {
    expect(Object.keys(SOURCE_GROUPS)).toEqual([...PM25_SOURCE_IDS]);
  });

  it('should sum each group and match names, leaving regions and cities out', () => {
    const { year, entities } = build(
      row('Czech_Republic', balanced),
      row('South_Asia', balanced),
      row('Prague', balanced, '-'),
      row('Argentina', balanced),
      row('Global', balanced),
    );

    expect(year).toBe(2017);
    expect(entities.map(({ code, name }) => [code, name])).toEqual([
      ['OWID_WRL', 'World'],
      ['ARG', 'Argentina'],
      ['CZE', 'Czechia'],
    ]);
    expect(entities[1].shares).toMatchObject({ agriculture: 60, transport: 40, homes: 0 });
  });

  it('should read a small negative residue as zero and reject a larger one', () => {
    const { entities } = build(
      row('Global', { ...balanced, 'Remaining Sources': -1.2, Waste: 1.2 }),
    );

    expect(entities[0].shares.other).toBe(0);
    expect(() => build(row('Global', { ...balanced, 'Remaining Sources': -2, Waste: 2 }))).toThrow(
      '"other" is -2',
    );
  });

  it('should reject unknown rows, missing columns, blanks and shares that do not add up', () => {
    expect(() => build(row('Global', balanced), row('Atlantis', balanced))).toThrow(
      'Unknown row "Atlantis"',
    );
    expect(() => build(row('Argentina', balanced))).toThrow('no "Global" row');
    expect(() => build(row('Global', { Agriculture: 50 }))).toThrow('add up to 50');
    expect(() => build(['Global', ...columns.map(() => ''), 1])).toThrow('is not a number');
    expect(() => buildSources({ ...context, rows: [['Country Name']] })).toThrow(
      'missing the columns',
    );
    expect(() => buildSources({ ...context, rows: [] })).toThrow('no "Country Name" row');
  });
});
