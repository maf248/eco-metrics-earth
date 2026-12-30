/**
 * @jest-environment node
 */
import fs from 'node:fs';
import path from 'node:path';

import { respondWithFixture } from '../../e2e/utils/owid-fixture-server';

const REPO_ROOT = path.resolve(__dirname, '../../../..');
const FIXTURES_DIR = path.join(REPO_ROOT, 'apps/web/e2e/fixtures');
const read = (file: string): string => fs.readFileSync(path.join(REPO_ROOT, file), 'utf8');

const CHARTS = [
  'annual-area-burnt-by-wildfires',
  'share-of-the-total-land-area-burnt-by-wildfires-each-year',
  'cumulative-area-burnt-by-wildfires-by-week',
  'annual-burned-area-by-landcover',
  'annual-carbon-dioxide-emissions',
];

describe('wildfires docs and fixtures', () => {
  it('should record the charts, the license and the discarded series in the source doc', () => {
    const text = read('docs/data-sources/wildfires.md');

    for (const chart of CHARTS) {
      expect(text).toContain(chart);
    }
    expect(text).toContain('https://gwis.jrc.ec.europa.eu/about-gwis/data-license');
    expect(text).toMatch(/Known limits/);
    expect(text).toMatch(/Discarded series/);
  });

  it('should carry data and metadata requests for the charts in the Postman collection', () => {
    const directory = 'postman/collections';
    const file = fs
      .readdirSync(path.join(REPO_ROOT, directory))
      .find((name) => name.startsWith('Our World in Data'));
    const raw = read(path.join(directory, file ?? ''));

    for (const chart of CHARTS) {
      expect(raw).toContain(`/${chart}.csv`);
      expect(raw).toContain(`/${chart}.metadata.json`);
    }
  });

  it.each(CHARTS)(
    'should serve the data of %s and the metadata of an indicator it names',
    (chart) => {
      expect(respondWithFixture(`/grapher/${chart}.csv?v=1`, FIXTURES_DIR).status).toBe(200);
      const metadata = respondWithFixture(`/grapher/${chart}.metadata.json`, FIXTURES_DIR);
      const { columns } = JSON.parse(metadata.body) as {
        columns: Record<string, { owidVariableId: number }>;
      };
      const served = Object.values(columns).filter(
        ({ owidVariableId }) =>
          respondWithFixture(`/v1/indicators/${owidVariableId}.metadata.json`, FIXTURES_DIR)
            .status === 200,
      );

      expect(served.length).toBeGreaterThanOrEqual(1);
    },
  );
});
