import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { StaticDataSource } from '@eco-metrics/shared';

import { OWID_PUBLISHER } from '../../src/modules/providers/owid/owid.attribution';
import { WATER_FOOTPRINT_META } from '../../src/modules/water-footprint/water-footprint.attribution';
import { WaterFootprintService } from '../../src/modules/water-footprint/water-footprint.service';

describe('WaterFootprintService over the real dataset', () => {
  const service = new WaterFootprintService();
  const products = service.getAllProducts();
  const [contribution] = service.getDataSources();
  const dataset = contribution.source as StaticDataSource;

  // When this fails, the data changed: update the date in water-footprint.attribution.ts together
  // with both values here.
  it('should be dated by its last change', () => {
    const file = readFileSync(
      join(__dirname, '../../src/modules/water-footprint/data/water-footprint.json'),
    );

    expect({
      sha256: createHash('sha256').update(file).digest('hex'),
      lastUpdated: WATER_FOOTPRINT_META.source.lastUpdated,
    }).toEqual({
      sha256: '706d2d88d48a119c37ab71f31ad14af6120c6bbf0d566568339657ae3f1ea49b',
      lastUpdated: '2026-11-30T00:00:00.000Z',
    });
  });

  it('should tag as green-blue the entries whose study counts no grey water', () => {
    const greenBlue = products.filter(({ waterType }) => waterType === 'green-blue');

    expect(greenBlue.map(({ product }) => product)).toEqual([
      'Cup of coffee (125 ml)',
      'Pair of leather shoes',
      'A4 sheet of paper',
    ]);
  });

  it('should derive 17 publications whose entry counts sum to the 60 rows', () => {
    expect(products).toHaveLength(60);
    expect(dataset.publications).toHaveLength(17);
    expect(dataset.publications.reduce((sum, { entryCount }) => sum + entryCount, 0)).toBe(60);
  });

  it('should list Poore & Nemecek once with 37 entries and its publication year', () => {
    const matches = dataset.publications.filter(
      ({ citation }) => citation === 'Poore & Nemecek (2018), Science',
    );

    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ entryCount: 37, publishedYear: 2018 });
  });

  it('should leave every water-footprint publication without a license', () => {
    expect(dataset.publications.some((publication) => 'license' in publication)).toBe(false);
  });

  it('should give every publication a numeric year and no dataset-level timestamp', () => {
    expect(dataset).not.toHaveProperty('lastUpdated');
    expect(dataset.publications.every(({ publishedYear }) => Number.isInteger(publishedYear))).toBe(
      true,
    );
  });

  it('should attach the OWID publisher to the 37 OWID rows and to no other', () => {
    const withPublisher = products.filter(({ publisher }) => publisher);

    expect(withPublisher).toHaveLength(37);
    expect(withPublisher.every(({ publisher }) => publisher === OWID_PUBLISHER)).toBe(true);
    expect(
      withPublisher.every(({ sourceUrl }) => new URL(sourceUrl).hostname === 'ourworldindata.org'),
    ).toBe(true);
  });

  it('should attach the OWID publisher to the OWID publication and citation text stays intact', () => {
    const owid = dataset.publications.find(({ publisher }) => publisher);

    expect(owid?.publisher).toEqual({
      provider: 'Our World in Data',
      license: 'CC BY 4.0',
      sourceUrl: 'https://ourworldindata.org',
    });
    expect(owid?.citation).toBe('Poore & Nemecek (2018), Science');
  });
});
