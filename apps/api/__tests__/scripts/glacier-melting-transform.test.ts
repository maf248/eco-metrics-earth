import {
  GLAMBIE_REGIONS,
  GLAMBIE_SOURCE,
  GLOBAL_FILE,
  GLOBAL_REGION,
  regionFile,
} from '../../../../scripts/lib/glacier-melting-source.mjs';
import { buildGlambieDataset } from '../../../../scripts/lib/glacier-melting-transform.mjs';

const HEADER =
  'start_dates,end_dates,glacier_area,region,combined_gt,combined_gt_errors,combined_mwe,combined_mwe_errors';
const YEARS = Array.from({ length: 24 }, (_, index) => 2000 + index);
const RETRIEVED = '2026-12-02';

/** The mass change of a region in a year: different for every region and year. */
const gtOf = (regionNumber: number, year: number): number => -regionNumber * 1.5 + (year - 2000);

function csv(region: string, gt: (year: number) => number, years = YEARS): string {
  const rows = years.map(
    (year) =>
      `${year}.0,${year + 1}.0,1000.5,${region},${gt(year)},12.3456,${gt(year) / 100},0.1234`,
  );
  return `${[HEADER, ...rows].join('\n')}\n`;
}

/** Twenty files whose regions add up to the global one in every year. */
function sourceFiles(): Record<string, string> {
  const total = (year: number): number =>
    GLAMBIE_REGIONS.reduce((sum, { number }) => sum + gtOf(number, year), 0);

  return {
    [GLOBAL_FILE]: csv(GLOBAL_REGION, total),
    ...Object.fromEntries(
      GLAMBIE_REGIONS.map((region) => [
        regionFile(region),
        csv(region.slug, (year) => gtOf(region.number, year)),
      ]),
    ),
  };
}

const build = (files: Record<string, string>): ReturnType<typeof buildGlambieDataset> =>
  buildGlambieDataset({ files, retrieved: RETRIEVED });

describe('GlaMBIE source identity', () => {
  it('should name the 19 regions by number and the files after them', () => {
    expect(GLAMBIE_REGIONS.map(({ number }) => number)).toEqual(
      Array.from({ length: 19 }, (_, index) => index + 1),
    );
    expect(regionFile(GLAMBIE_REGIONS[0])).toBe('1_alaska.csv');
    expect(regionFile(GLAMBIE_REGIONS[18])).toBe('19_antarctic_and_subantarctic.csv');
    expect(GLOBAL_FILE).toBe('0_global.csv');
  });

  it('should describe the release of 16 July 2024 and the 24 calendar years', () => {
    expect(GLAMBIE_SOURCE).toMatchObject({
      doi: '10.5904/wgms-glambie-2024-07',
      releaseDate: '2024-07-16',
      startYear: 2000,
      endYear: 2023,
    });
  });
});

describe('buildGlambieDataset', () => {
  it('should build 24 finite values per series, the regions in number order and the dates', () => {
    const dataset = build(sourceFiles());

    expect(dataset).toMatchObject({
      lastUpdated: '2024-07-16',
      retrieved: RETRIEVED,
      startYear: 2000,
      endYear: 2023,
    });
    expect(dataset.global.gt).toHaveLength(24);
    expect(dataset.global.gtError).toEqual(new Array(24).fill(12.35));
    expect(dataset.global.mwe).toHaveLength(24);
    expect(dataset.regions.map(({ number, id }) => [number, id])).toEqual(
      GLAMBIE_REGIONS.map(({ number, slug }) => [number, slug]),
    );
    for (const { gt, mwe } of dataset.regions) {
      expect(gt).toHaveLength(24);
      expect(mwe).toHaveLength(24);
      expect([...gt, ...mwe].every(Number.isFinite)).toBe(true);
    }
  });

  it('should round the mass to 2 decimals and the thickness to 3', () => {
    const mass = -78.04414729402814;
    const dataset = build({
      [GLOBAL_FILE]: csv(GLOBAL_REGION, () => mass),
      ...Object.fromEntries(
        GLAMBIE_REGIONS.map((region) => [
          regionFile(region),
          csv(region.slug, () => mass / GLAMBIE_REGIONS.length),
        ]),
      ),
    });

    expect(dataset.global.gt[0]).toBe(-78.04);
    expect(dataset.global.mwe[0]).toBe(-0.78);
    expect(dataset.regions[0].gt[0]).toBe(-4.11);
    expect(dataset.regions[0].mwe[0]).toBe(-0.041);
  });

  it('should write the same bytes for the same input', () => {
    expect(JSON.stringify(build(sourceFiles()))).toBe(JSON.stringify(build(sourceFiles())));
  });

  it('should throw naming the year when the regions do not add up to the global value', () => {
    const files = sourceFiles();
    files[regionFile(GLAMBIE_REGIONS[0])] = csv('alaska', (year) =>
      year === 2010 ? gtOf(1, year) + 1 : gtOf(1, year),
    );

    expect(() => build(files)).toThrow(/2010: the regions add up to/);
  });

  it('should accept a difference below 0.01 Gt', () => {
    const files = sourceFiles();
    files[regionFile(GLAMBIE_REGIONS[0])] = csv('alaska', (year) =>
      year === 2010 ? gtOf(1, year) + 0.005 : gtOf(1, year),
    );

    expect(() => build(files)).not.toThrow();
  });

  it('should throw naming the file when it has 23 rows', () => {
    const files = sourceFiles();
    files['3_arctic_canada_north.csv'] = csv(
      'arctic_canada_north',
      (year) => gtOf(3, year),
      YEARS.slice(0, 23),
    );

    expect(() => build(files)).toThrow(
      /3_arctic_canada_north\.csv: expected the 24 calendar years/,
    );
  });

  it('should throw naming the file when a file is missing', () => {
    const files = sourceFiles();
    delete files['7_svalbard.csv'];

    expect(() => build(files)).toThrow('7_svalbard.csv: the file is missing');
  });

  it('should throw naming the global file when it is missing', () => {
    const files = sourceFiles();
    delete files[GLOBAL_FILE];

    expect(() => build(files)).toThrow('0_global.csv: the file is missing');
  });

  it('should throw naming the file for an unknown region file', () => {
    expect(() => build({ ...sourceFiles(), '20_mars.csv': '' })).toThrow(
      '20_mars.csv: not a known GlaMBIE region file',
    );
  });

  it('should throw naming the file and year when the region column does not match', () => {
    const files = sourceFiles();
    files['6_iceland.csv'] = csv('svalbard', (year) => gtOf(6, year));

    expect(() => build(files)).toThrow(
      '6_iceland.csv 2000: the region column is "svalbard", expected "iceland"',
    );
  });

  it('should throw naming the file and year for a value that is not a finite number', () => {
    const files = sourceFiles();
    files['6_iceland.csv'] = files['6_iceland.csv'].replace(
      '2005.0,2006.0,1000.5',
      '2005.0,2006.0,NaN',
    );

    expect(() => build(files)).toThrow(
      /6_iceland\.csv 2005: glacier_area "NaN" is not a finite number/,
    );
  });

  it('should throw for an empty value', () => {
    const files = sourceFiles();
    files['6_iceland.csv'] = files['6_iceland.csv'].replace(
      '2005.0,2006.0,1000.5',
      '2005.0,2006.0,',
    );

    expect(() => build(files)).toThrow(
      /6_iceland\.csv 2005: glacier_area "" is not a finite number/,
    );
  });

  it('should throw when the header changed', () => {
    const files = sourceFiles();
    files['6_iceland.csv'] = files['6_iceland.csv'].replace('combined_gt,', 'gt,');

    expect(() => build(files)).toThrow(/6_iceland\.csv: the header is not/);
  });

  it('should throw when a row has the wrong number of columns', () => {
    const files = sourceFiles();
    files['6_iceland.csv'] = files['6_iceland.csv'].replace(',0.1234\n2001.0', '\n2001.0');

    expect(() => build(files)).toThrow(/6_iceland\.csv 2000: expected 8 columns, got 7/);
  });

  it('should throw when the period of a row is not the calendar year', () => {
    const files = sourceFiles();
    files['6_iceland.csv'] = files['6_iceland.csv'].replace('2001.0,2002.0', '2001.5,2002.5');

    expect(() => build(files)).toThrow(/6_iceland\.csv 2001: the period is 2001\.5 to 2002\.5/);
  });
});
