import { listCountryEntityCodes, ISO3_TO_ISO2, WORLD_ENTITY_CODE } from '@eco-metrics/shared';

import { ProviderDataError } from '../../../src/common/errors/provider-error';
import {
  FAOSTAT_AREA_CODE_NAMES,
  FAOSTAT_AREA_TO_ISO3,
  FAOSTAT_ENTITY_NAMES,
  FAOSTAT_HEADER,
} from '../../../src/modules/providers/faostat/faostat.constants';
import {
  assertAreaCodes,
  parseFaostatCsv,
  splitCsvLine,
} from '../../../src/modules/providers/faostat/faostat.parser';

interface RowOptions {
  element?: string;
  unit?: string;
  name?: string;
}

/** One data line as the real file writes it: every cell quoted, an empty trailing note. */
function row(areaCode: number, item: string, year: number, value: string, o: RowOptions = {}) {
  const cells = [
    String(areaCode),
    "'000",
    o.name ?? `Area ${areaCode}`,
    '6600',
    item,
    '5110',
    o.element ?? 'Area',
    String(year),
    String(year),
    o.unit ?? '1000 ha',
    value,
    'E',
  ];
  return `${cells.map((cell) => `"${cell}"`).join(',')},`;
}

const YEARS = Array.from({ length: 36 }, (_, index) => 1990 + index);

/** Planted, natural and forest land lines of one area for every year. */
function areaRows(areaCode: number, planted = 100, natural = 900, forest = 1000): string[] {
  return YEARS.flatMap((year) => [
    row(areaCode, 'Planted Forest', year, String(planted + year - 1990)),
    row(areaCode, 'Naturally regenerating forest', year, String(natural)),
    row(areaCode, 'Forest land', year, String(forest + year - 1990)),
  ]);
}

function csv(lines: string[], header = FAOSTAT_HEADER): string {
  return [header, ...lines].join('\n');
}

const WORLD = areaRows(5000);

function parse(lines: string[], minCountries = 0) {
  return parseFaostatCsv(csv([...WORLD, ...lines]), minCountries);
}

describe('splitCsvLine', () => {
  it('should split quoted cells that hold commas and doubled quotes', () => {
    expect(splitCsvLine('"1","China, mainland","say ""hi""",')).toEqual([
      '1',
      'China, mainland',
      'say "hi"',
      '',
    ]);
  });

  it('should throw on an unclosed quote', () => {
    expect(() => splitCsvLine('"1","open')).toThrow(ProviderDataError);
  });
});

describe('parseFaostatCsv rows', () => {
  it('should keep the World and a mapped country as thousand hectares by year', () => {
    const { entities } = parse(areaRows(21));

    const brazil = entities.find(({ code }) => code === 'BRA');
    expect(brazil?.planted[1990]).toBe(100);
    expect(brazil?.natural[2025]).toBe(900);
    expect(entities.some(({ code }) => code === WORLD_ENTITY_CODE)).toBe(true);
  });

  it('should keep only rows of the three items with the element Area', () => {
    const extra = [
      row(21, 'Primary Forest', 2020, '5'),
      row(21, 'Planted Forest', 2020, '7', { element: 'Share in Forest land', unit: '%' }),
      row(21, 'Forest land', 2020, '7', {
        element: 'Carbon stock in living biomass',
        unit: 'million t',
      }),
    ];

    const { entities } = parse([...areaRows(21), ...extra]);

    const brazil = entities.find(({ code }) => code === 'BRA');
    expect(brazil?.planted[2020]).toBe(130);
    expect(Object.keys(brazil?.planted ?? {})).toHaveLength(36);
  });

  it('should map China (351) and drop China, mainland (41)', () => {
    const { entities } = parse([...areaRows(351), ...areaRows(41)]);

    expect(entities.filter(({ code }) => code === 'CHN')).toHaveLength(1);
    expect(entities).toHaveLength(2);
  });

  it.each([
    ['Africa', 5100],
    ['Least Developed Countries', 5801],
    ['Sudan (former)', 206],
    ['USSR', 228],
    ['Serbia and Montenegro', 186],
  ])('should drop %s', (_, code) => {
    const { entities } = parse(areaRows(code));

    expect(entities.map(({ code: entity }) => entity)).toEqual([WORLD_ENTITY_CODE]);
  });

  it('should treat a blank value as no value', () => {
    const lines = areaRows(21).map((line) =>
      line.includes('"Planted Forest","5110","Area","2025"')
        ? row(21, 'Planted Forest', 2025, '')
        : line,
    );

    const brazil = parse(lines).entities.find(({ code }) => code === 'BRA');

    expect(brazil?.planted[2025]).toBeUndefined();
    expect(brazil?.planted[2024]).toBe(134);
  });

  it('should tolerate CRLF line endings', () => {
    const text = csv([...WORLD, ...areaRows(21)]).replace(/\n/g, '\r\n');

    expect(parseFaostatCsv(text, 1).entities).toHaveLength(2);
  });

  it('should keep a country whose components differ from its forest land by 4%', () => {
    const { entities } = parse(areaRows(21, 100, 900, 1040));

    expect(entities.some(({ code }) => code === 'BRA')).toBe(true);
  });

  it('should not keep an area with only a Forest land row', () => {
    const { entities } = parse([row(21, 'Forest land', 2020, '5')]);

    expect(entities.some(({ code }) => code === 'BRA')).toBe(false);
  });
});

describe('parseFaostatCsv failures', () => {
  it('should throw for a changed header', () => {
    expect(() => parseFaostatCsv(csv(WORLD, 'Area Code,Area,Item'), 1)).toThrow(ProviderDataError);
  });

  it('should throw for an empty file', () => {
    expect(() => parseFaostatCsv('', 1)).toThrow(ProviderDataError);
  });

  it('should throw for a used row in another unit', () => {
    const lines = [...areaRows(21), row(21, 'Planted Forest', 2026, '5', { unit: 'ha' })];

    expect(() => parse(lines)).toThrow(/unit "ha"/);
  });

  it.each([
    ['text', 'abc'],
    ['an infinity', 'Infinity'],
    ['a NaN', 'NaN'],
    ['a negative number', '-4'],
  ])('should throw for a value that is %s', (_, value) => {
    expect(() => parse([row(21, 'Planted Forest', 2026, value)])).toThrow(ProviderDataError);
  });

  it('should throw for a repeated area, item and year', () => {
    const lines = [row(21, 'Planted Forest', 2020, '1'), row(21, 'Planted Forest', 2020, '2')];

    expect(() => parse(lines)).toThrow(/repeats the year 2020/);
  });

  it('should throw for a line with the wrong column count', () => {
    expect(() => parse(['"21","x","Planted Forest","Area"'])).toThrow(ProviderDataError);
  });

  it('should throw for a year that is not a year', () => {
    expect(() => parse([row(21, 'Planted Forest', 20, '1')])).toThrow(/is not a year/);
  });

  it('should throw when the World is missing', () => {
    expect(() => parseFaostatCsv(csv(areaRows(21)), 1)).toThrow(/no World/);
  });

  it('should throw when the World has fewer than 30 years', () => {
    const short = areaRows(5000).slice(0, 29 * 3);

    expect(() => parseFaostatCsv(csv([...short, ...areaRows(21)]), 1)).toThrow(/fewer than 30/);
  });

  it('should throw when the World planted plus natural is 5% away from forest land', () => {
    const world = areaRows(5000, 100, 900, 1050).filter((line) => !line.includes('"Forest land"'));
    const forest = YEARS.map((year) => row(5000, 'Forest land', year, '1050'));

    expect(() => parseFaostatCsv(csv([...world, ...forest, ...areaRows(21)]), 1)).toThrow(
      /away from forest land/,
    );
  });

  it('should throw when the World has no forest land for a year', () => {
    const world = areaRows(5000).filter((line) => !line.includes('"Forest land"'));

    expect(() => parseFaostatCsv(csv([...world, ...areaRows(21)]), 1)).toThrow(/no forest land/);
  });

  it('should throw with fewer than 100 countries by default', () => {
    expect(() => parseFaostatCsv(csv([...WORLD, ...areaRows(21)]))).toThrow(/fewer than 100/);
  });

  it('should accept a file with 100 countries by default', () => {
    const codes = Object.keys(FAOSTAT_AREA_TO_ISO3)
      .map(Number)
      .filter((code) => code !== 5000)
      .slice(0, 100);
    const lines = codes.flatMap((code) => areaRows(code));

    expect(parseFaostatCsv(csv([...WORLD, ...lines])).entities).toHaveLength(101);
  });
});

describe('the FAO area table', () => {
  const countryCodes = Object.values(FAOSTAT_AREA_TO_ISO3).filter(
    (code) => code !== WORLD_ENTITY_CODE,
  );

  it('should map every value to the shared allowlist and an alpha-2 code', () => {
    const allowed = new Set(listCountryEntityCodes());

    for (const code of countryCodes) {
      expect(allowed.has(code)).toBe(true);
      expect(ISO3_TO_ISO2[code]).toBeDefined();
    }
  });

  it('should not repeat an ISO3 value', () => {
    expect(new Set(countryCodes).size).toBe(countryCodes.length);
  });

  it('should map China to CHN and leave out mainland, aggregates and former states', () => {
    expect(FAOSTAT_AREA_TO_ISO3[351]).toBe('CHN');
    for (const code of [41, 5100, 5801, 206, 228, 248, 186, 96, 128, 214]) {
      expect(FAOSTAT_AREA_TO_ISO3[code]).toBeUndefined();
    }
    expect(FAOSTAT_AREA_TO_ISO3[5000]).toBe(WORLD_ENTITY_CODE);
  });

  it('should name every mapped entity, with a FAO name for each mapped area code', () => {
    for (const code of [...countryCodes, WORLD_ENTITY_CODE]) {
      expect(FAOSTAT_ENTITY_NAMES[code]).toEqual(expect.any(String));
    }
    expect(Object.keys(FAOSTAT_AREA_CODE_NAMES)).toHaveLength(countryCodes.length + 1);
  });
});

describe('assertAreaCodes', () => {
  const header = 'Area Code,M49 Code,Area';

  it('should accept the expected names and codes the table does not know', () => {
    expect(() =>
      assertAreaCodes(
        [header, "5000,'001,World", "351,'159,China", "9999,'999,Atlantis"].join('\n'),
      ),
    ).not.toThrow();
  });

  it('should throw for a changed header', () => {
    expect(() => assertAreaCodes('Area Code,Area\n5000,World')).toThrow(ProviderDataError);
  });

  it('should throw when the World is missing', () => {
    expect(() => assertAreaCodes([header, "351,'159,China"].join('\n'))).toThrow(/World/);
  });

  it('should throw when a mapped code names another area', () => {
    expect(() =>
      assertAreaCodes([header, "5000,'001,World", "351,'159,Atlantis"].join('\n')),
    ).toThrow(/area 351/);
  });

  it('should throw for a line without a numeric code', () => {
    expect(() => assertAreaCodes([header, "5000,'001,World", 'x,y,z'].join('\n'))).toThrow(
      ProviderDataError,
    );
  });
});
