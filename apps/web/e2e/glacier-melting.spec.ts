import { expect, test, type Locator, type Page } from '@playwright/test';

import { apiHeaders } from './utils/api-env';
import {
  CATEGORY_DESCRIPTION_SAMPLES,
  CATEGORY_METADATA_TITLES,
  categoryPage,
} from './utils/pages';
import { structuredDataBlocks } from './utils/structuredData';

const API_BASE_URL = process.env['API_BASE_URL'] || 'http://localhost:3001/api/v1';

const PAGE_URL = '/glacier-melting/';

/**
 * The GlaMBIE data is bundled with the API, so its figures are the real ones: 6,542 Gt lost from
 * 2000 to 2023, 18 mm of sea level. The WGMS fixture is the whole real file (31 m of ice, 28 m of
 * water equivalent since 1970). The NSIDC fixtures are trimmed (see `fixtures/nsidc/README.md`): the
 * Septembers of 1981, 1983, 1984 and 1986 have no rows, so the first window is 1979–1992 and the
 * sea ice change is −35% (7.04 and 4.61 million km²), not the live −36% of 1979–1988.
 */
const FIGURES = {
  'glacier-key-figure-reference': [/31\sm/, /m of water equivalent/, /divided by 0\.9/],
  'glacier-key-figure-global': [/6,542\sGt/, /18\smm of sea level rise/, /362\sGt per millimetre/],
  'glacier-key-figure-sea-ice': [
    /−35%/,
    /September average extent: 7\.04\smillion km² in 1979–1992 and 4\.61 in 2017–2026/,
    /10 Septembers/,
  ],
} as const;

const SECTIONS = [
  'Global glacier loss',
  'Glacier regions',
  'Long record: reference glaciers',
  'Sea ice',
] as const;

type SectionName = (typeof SECTIONS)[number];

/** A section is the region its own `<h2>` names. */
const section = (page: Page, name: SectionName) => page.getByRole('region', { name, exact: true });

const chart = (scope: Locator) => scope.getByTestId('echart').locator('svg').first();

/** Collects console errors and uncaught page errors for the lifetime of the page. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Scrolls a section into view and waits for its lazily mounted chart. */
async function chartOf(page: Page, name: SectionName): Promise<Locator> {
  const scope = section(page, name);
  await scope.scrollIntoViewIfNeeded();
  await expect(chart(scope)).toBeVisible();
  return scope;
}

async function expectKeyFigures(page: Page): Promise<void> {
  for (const [testId, texts] of Object.entries(FIGURES)) {
    for (const text of texts) {
      await expect(page.getByTestId(testId)).toContainText(text);
    }
  }
}

test.describe('Glacier Melting page', () => {
  test.describe('Core render', () => {
    test(
      'should render the heading, the intro, the key figures and the four sections',
      { tag: '@smoke' },
      async ({ page }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.status()).toBe(200);

        await expect(
          page.getByRole('heading', { name: 'Glacier Melting', level: 1 }),
        ).toBeVisible();
        await expect(page.getByTestId('glacier-intro')).toContainText(
          'Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023, and Arctic summer sea ice is 35% smaller than in 1979–1992.',
        );
        await expectKeyFigures(page);
        await expect(chart(section(page, SECTIONS[0]))).toBeVisible();

        for (const name of SECTIONS) {
          await expect(section(page, name).getByRole('heading', { level: 2, name })).toBeVisible();
          await chartOf(page, name);
        }
      },
    );

    test('should list the three figures in order', async ({ page }) => {
      await page.goto(PAGE_URL);

      const ids = await page
        .getByTestId('glacier-key-figures')
        .getByRole('listitem')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-testid')));
      expect(ids).toEqual([
        'glacier-key-figure-reference',
        'glacier-key-figure-global',
        'glacier-key-figure-sea-ice',
      ]);
    });

    test('should show neither the stale notice nor the unavailable state while the providers are healthy', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      await expect(chart(section(page, SECTIONS[0]))).toBeVisible();
      await expect(page.getByTestId('stale-data-notice')).toHaveCount(0);
      await expect(page.getByTestId('data-unavailable')).toHaveCount(0);
    });

    test('should render the charts below the fold only after they scroll into view', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const seaIce = section(page, 'Sea ice');

      await expect(seaIce.getByTestId('chart-skeleton').first()).toBeAttached();
      await expect(seaIce.getByTestId('echart')).toHaveCount(0);

      await seaIce.scrollIntoViewIfNeeded();

      await expect(chart(seaIce)).toBeVisible();
    });

    test('should log no console errors while the charts mount and the theme changes', async ({
      page,
    }) => {
      const errors = collectErrors(page);
      await page.goto(PAGE_URL);
      for (const name of SECTIONS) {
        await chartOf(page, name);
      }
      await page.getByRole('button', { name: 'Toggle light/dark mode' }).click();

      expect(errors).toEqual([]);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('should include the intro, the key figures, every heading and the tables in the HTML', async ({
        page,
      }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.ok()).toBe(true);

        await expect(page.getByTestId('glacier-intro')).toBeVisible();
        await expectKeyFigures(page);
        expect(await page.locator('main h2').allTextContents()).toEqual([...SECTIONS]);
        await expect(page.getByRole('table', { includeHidden: true }).first()).toBeAttached();
      });
    });
  });

  test.describe('Global glacier loss', () => {
    test(
      'should switch between bars by year and the cumulative area',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const global = section(page, 'Global glacier loss');
        await expect(global.getByRole('radio', { name: 'By year' })).toBeChecked();
        await expect(
          global.getByRole('heading', { level: 3, name: /mass change each year, 2000–2023/ }),
        ).toBeVisible();

        await global.getByText('Cumulative', { exact: true }).click();

        await expect(global.getByRole('radio', { name: 'Cumulative' })).toBeChecked();
        await expect(
          global.getByRole('heading', { level: 3, name: /total mass change since 2000/ }),
        ).toBeVisible();
        await expect(chart(global)).toBeVisible();
      },
    );

    test('should name the uncertainty as a 95% confidence interval and show both views in the table', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const global = section(page, 'Global glacier loss');
      await expect(global.getByTestId('glacier-uncertainty-note')).toContainText('95%');

      await global.getByText('View data table').click();

      const headers = global.getByRole('columnheader');
      await expect(headers).toHaveCount(6);
      await expect(headers.nth(2)).toContainText('95% CI');
      await expect(headers.nth(4)).toContainText('Cumulative mass');
    });

    test('should make no network request when a toggle changes', async ({ page }) => {
      await page.goto(PAGE_URL);
      const global = await chartOf(page, 'Global glacier loss');
      const requests: string[] = [];
      page.on('request', (request) => requests.push(request.url()));

      await global.getByText('Cumulative', { exact: true }).click();
      await expect(global.getByRole('radio', { name: 'Cumulative' })).toBeChecked();

      // The area chart is a different series type, so its code may load; no data is fetched.
      expect(requests.filter((url) => /\/api\/|:3001|\.csv|\.json(\?|$)/.test(url))).toEqual([]);
    });
  });

  test.describe('Glacier regions', () => {
    test('should rank the 19 regions and say that the ice sheets are not included', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const regions = await chartOf(page, 'Glacier regions');
      await expect(regions.getByTestId('glacier-regions-notes')).toContainText(
        'not the ice sheets themselves',
      );

      await regions.getByText('View data table').click();

      await expect(regions.getByRole('table').locator('tbody tr')).toHaveCount(19);
    });

    test(
      'should switch the measure and keep the table sortable',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const regions = await chartOf(page, 'Glacier regions');

        await regions.getByText('Mass (Gt)').click();
        await expect(regions.getByRole('radio', { name: 'Mass (Gt)' })).toBeChecked();
        await regions.getByText('View data table').click();
        const firstRegion = regions
          .getByRole('table')
          .locator('tbody tr')
          .first()
          .getByRole('rowheader');
        const before = await firstRegion.textContent();
        await regions.getByRole('table').getByRole('button').first().click();

        await expect(firstRegion).not.toHaveText(before ?? '');
      },
    );
  });

  test.describe('Reference glaciers', () => {
    test('should explain why the record starts in 1970 and show every year in the table', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const record = await chartOf(page, 'Long record: reference glaciers');
      await expect(record.getByTestId('reference-glaciers-caveat')).toContainText(
        'The record starts in 1970',
      );

      await record.getByText('View data table').click();

      await expect(record.getByRole('table').locator('tbody tr').first()).toBeVisible();
    });
  });

  test.describe('Sea ice', () => {
    test(
      'should drive both charts and both tables with one hemisphere toggle',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const seaIce = await chartOf(page, 'Sea ice');
        await expect(seaIce.getByRole('radio', { name: 'Arctic', exact: true })).toBeChecked();
        await expect(
          seaIce.getByRole('heading', { level: 3, name: /^Arctic sea ice extent each day/ }),
        ).toBeVisible();

        await seaIce.getByText('Antarctic', { exact: true }).click();

        await expect(seaIce.getByRole('radio', { name: 'Antarctic', exact: true })).toBeChecked();
        await expect(
          seaIce.getByRole('heading', { level: 3, name: /^Antarctic sea ice extent each day/ }),
        ).toBeVisible();
        await expect(
          seaIce.getByRole('heading', { level: 3, name: /^Antarctic sea ice: lowest and highest/ }),
        ).toBeVisible();
        expect(new URL(page.url()).search).toBe('');
      },
    );

    test('should state the record, the average line and the incomplete current year', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const seaIce = await chartOf(page, 'Sea ice');

      await expect(seaIce.getByTestId('sea-ice-record')).toContainText(
        'Lowest daily extent on record',
      );
      await expect(seaIce.getByTestId('sea-ice-line-key')).toContainText('1981–2010 average');
      await expect(seaIce.getByTestId('sea-ice-complete-year-note')).toContainText(
        'is not complete yet',
      );
    });

    test('should note that the table lists the most recent 90 days', async ({ page }) => {
      await page.goto(PAGE_URL);
      const seaIce = await chartOf(page, 'Sea ice');

      await seaIce.getByText('View data table').first().click();

      await expect(seaIce.getByText('Showing the most recent 90 days')).toBeVisible();
    });
  });

  test.describe('SEO', () => {
    test('should carry its title, description, canonical, one Dataset and no noindex', async ({
      page,
      request,
    }) => {
      const cp = categoryPage('glacier-melting');
      await page.goto(cp.url);
      await expect(page).toHaveTitle(cp.title);
      expect(cp.title).toContain(CATEGORY_METADATA_TITLES['glacier-melting']);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        CATEGORY_DESCRIPTION_SAMPLES['glacier-melting'],
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        /\/glacier-melting\/$/,
      );

      const html = await (await request.get(PAGE_URL)).text();
      expect(html).not.toContain('name="robots"');
      expect(structuredDataBlocks(html, 'Dataset')).toHaveLength(1);
    });

    test('should be in the sitemap dated with its data', async ({ request }) => {
      const text = await (await request.get('/sitemap.xml')).text();
      const entry = text
        .split('<url>')
        .find((block) => block.includes('<loc>http://localhost:3000/glacier-melting/</loc>'));

      expect(entry).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}/);
    });
  });

  test.describe('Dependencies health', () => {
    test('should report WGMS and NSIDC up against the fixture server', async ({ request }) => {
      const response = await request.get(`${API_BASE_URL}/health/dependencies`, {
        headers: apiHeaders(),
      });

      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body.status).toBe('ok');
      expect(body.info.wgms.status).toBe('up');
      expect(body.info.nsidc.status).toBe('up');
    });
  });

  test.describe('Narrow viewport (360 px)', () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test(
      'should not overflow horizontally, with the toggles and table controls at least 44 px tall',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        for (const name of SECTIONS) {
          await chartOf(page, name);
        }

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);

        for (const locator of [
          section(page, 'Global glacier loss').getByRole('radio').first().locator('xpath=..'),
          section(page, 'Glacier regions').getByRole('radio').first().locator('xpath=..'),
          section(page, 'Sea ice').getByRole('radio').first().locator('xpath=..'),
          section(page, 'Sea ice').locator('details summary').first(),
        ]) {
          const box = await locator.boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }
      },
    );
  });
});
