import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  CATEGORY_DESCRIPTION_SAMPLES,
  CATEGORY_METADATA_TITLES,
  categoryPage,
} from './utils/pages';
import { structuredDataBlocks } from './utils/structuredData';

const PAGE_URL = '/plastic-pollution/';

/**
 * The four OECD sections are bundled with the API, so their figures are the real ones. The
 * countries section reads the OWID fixtures of `fixtures/owid/README.md` (real 2020 values).
 */
const FIGURES = {
  'plastic-key-figure-recycled': [
    /9%/,
    /32\.8\sMt of 353\sMt of plastic waste in 2019/,
    /4% in 2000/,
  ],
  'plastic-key-figure-leaked': [/22\sMt/, /19\.4\sMt larger pieces and 2\.7\sMt microplastics/],
  'plastic-key-figure-ocean': [/30\sMt/, /109\sMt more in rivers and lakes/],
} as const;

const SECTIONS = [
  'Plastics use',
  'What happens to plastic waste',
  'Plastic leakage into nature and the ocean',
  'Plastic pollution by country',
  'Plastic pollution outlook to 2060',
] as const;

type SectionName = (typeof SECTIONS)[number];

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

test.describe('Plastic Pollution page', () => {
  test.describe('Core render', () => {
    test(
      'should render the heading, the intro, the key figures and the five sections',
      { tag: '@smoke' },
      async ({ page }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.status()).toBe(200);

        await expect(
          page.getByRole('heading', { name: 'Plastic Pollution', level: 1 }),
        ).toBeVisible();
        await expect(page.getByTestId('plastic-intro')).toContainText(
          'Of the plastic we throw away, less than 1 tonne in 10 is recycled.',
        );
        for (const [testId, texts] of Object.entries(FIGURES)) {
          for (const text of texts) {
            await expect(page.getByTestId(testId)).toContainText(text);
          }
        }
        for (const name of SECTIONS) {
          await expect(section(page, name).getByRole('heading', { level: 2, name })).toBeVisible();
        }
        await expect(chart(section(page, SECTIONS[0]))).toBeVisible();
        await expect(page.getByTestId('stale-data-notice')).toHaveCount(0);
        await expect(page.getByTestId('data-unavailable')).toHaveCount(0);
      },
    );

    test('should list the three figures in order', async ({ page }) => {
      await page.goto(PAGE_URL);

      const ids = await page
        .getByTestId('plastic-key-figures')
        .getByRole('listitem')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-testid')));
      expect(ids).toEqual(Object.keys(FIGURES));
    });

    test('should render the charts below the fold only after they scroll into view', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const outlook = section(page, 'Plastic pollution outlook to 2060');

      await expect(outlook.getByTestId('echart')).toHaveCount(0);
      await outlook.scrollIntoViewIfNeeded();

      await expect(chart(outlook)).toBeVisible();
    });

    test('should log no console errors while the charts mount', async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(PAGE_URL);
      for (const name of SECTIONS) {
        await section(page, name).scrollIntoViewIfNeeded();
      }
      await expect(chart(section(page, SECTIONS[4]))).toBeVisible();

      expect(errors).toEqual([]);
    });
  });

  test.describe('Waste and leakage', () => {
    test('should change the waste region without touching the leakage region', async ({ page }) => {
      await page.goto(PAGE_URL);
      const waste = section(page, 'What happens to plastic waste');
      const leakage = section(page, 'Plastic leakage into nature and the ocean');

      await waste.getByLabel('Region for plastic waste').selectOption({ label: 'India' });

      await expect(waste.getByLabel('Region for plastic waste')).toHaveValue('IND');
      await expect(waste.getByText(/^India: what happens to plastic waste/)).toBeAttached();
      await expect(
        waste.getByRole('table', { name: /^India: plastic waste by/, includeHidden: true }),
      ).toBeAttached();
      await expect(leakage.getByLabel('Region for plastic leakage')).toHaveValue('world');
      await expect(leakage.getByText(/^World: from plastic waste/)).toBeVisible();
    });

    test('should show the funnel of five steps and the microplastics aside', async ({ page }) => {
      await page.goto(PAGE_URL);
      const funnel = page.getByTestId('plastic-funnel');

      await expect(funnel.getByRole('listitem')).toHaveCount(5);
      await expect(page.getByTestId('plastic-funnel-waste')).toContainText('353');
      await expect(page.getByTestId('plastic-funnel-macro')).toContainText('19');
      await expect(page.getByTestId('plastic-funnel-side')).toContainText('2.7');
    });

    test('should follow the leakage region in the funnel', async ({ page }) => {
      await page.goto(PAGE_URL);
      const leakage = section(page, 'Plastic leakage into nature and the ocean');

      await leakage.getByLabel('Region for plastic leakage').selectOption({ index: 1 });

      await expect(page.getByTestId('plastic-funnel').getByRole('listitem')).toHaveCount(5);
      await expect(page.getByTestId('plastic-garbage-patch')).toBeVisible();
    });
  });

  test.describe('Countries', () => {
    test('should show the map, then the total measure and a sortable ranking', async ({ page }) => {
      await page.goto(PAGE_URL);
      const countries = section(page, 'Plastic pollution by country');
      await countries.scrollIntoViewIfNeeded();

      await expect(chart(countries)).toBeVisible();
      await expect(countries.getByRole('radio', { name: 'Per person' })).toBeChecked();

      await countries.getByText('Total', { exact: true }).first().click();
      await expect(countries.getByRole('radio', { name: 'Total' })).toBeChecked();

      await countries.getByText('View data table').click();
      const rows = countries.getByRole('table').getByRole('row');
      await expect(rows.nth(1)).toContainText('India');
    });

    test('should sort the ranking by country name from the header', async ({ page }) => {
      await page.goto(PAGE_URL);
      const countries = section(page, 'Plastic pollution by country');
      await countries.scrollIntoViewIfNeeded();
      await countries.getByText('View data table').click();

      const header = countries.getByRole('columnheader', { name: /^Country/ });
      await header.getByRole('button').click();

      await expect(header).toHaveAttribute('aria-sort', 'ascending');
      const names = await countries.getByRole('table').getByRole('rowheader').allTextContents();
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
      await expect(
        countries.getByRole('table').getByRole('row').nth(1).getByRole('cell').first(),
      ).toHaveText('1');
    });

    test('should show the world note derived from the payload', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('plastic-countries-note')).toContainText('52');
    });
  });

  test.describe('Outlook', () => {
    test('should switch the outlook metric', async ({ page }) => {
      await page.goto(PAGE_URL);
      const outlook = section(page, 'Plastic pollution outlook to 2060');
      await outlook.scrollIntoViewIfNeeded();

      await expect(page.getByTestId('plastic-outlook-sentence')).toContainText(
        'Plastic leaked to nature in 2060: Baseline 44.2\u00a0Mt',
      );
      await outlook.getByText('Waste', { exact: true }).click();

      await expect(page.getByTestId('plastic-outlook-sentence')).toContainText(
        'Plastic waste in 2060: Baseline 1,014.1\u00a0Mt',
      );
    });
  });

  test.describe('Metadata, structured data and links', () => {
    test('should carry its title, description and one Dataset', async ({ page, request }) => {
      const cp = categoryPage('plastic-pollution');
      await page.goto(PAGE_URL);

      await expect(page).toHaveTitle(cp.title);
      expect(cp.title).toContain(CATEGORY_METADATA_TITLES['plastic-pollution']);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        CATEGORY_DESCRIPTION_SAMPLES['plastic-pollution'],
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        /\/plastic-pollution\/$/,
      );
      const html = await (await request.get(PAGE_URL)).text();
      expect(structuredDataBlocks(html, 'Dataset')).toHaveLength(1);
    });

    test('should be listed in the sitemap', async ({ request }) => {
      const text = await (await request.get('/sitemap.xml')).text();

      expect(text).toContain('/plastic-pollution/</loc>');
    });

    test('should link to waste and recycling and ocean health', async ({ page }) => {
      await page.goto(PAGE_URL);
      const related = page.getByTestId('related-category-links');

      await expect(related.getByRole('link', { name: 'Waste & Recycling' })).toHaveAttribute(
        'href',
        /\/waste-recycling\/?$/,
      );
      await expect(related.getByRole('link', { name: 'Ocean Health' })).toHaveAttribute(
        'href',
        /\/ocean-health\/?$/,
      );
    });
  });

  test.describe('Layout', () => {
    test(
      'should not overflow horizontally, with the selects, toggles and sort headers at least 44 px tall',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        for (const name of SECTIONS) {
          await section(page, name).scrollIntoViewIfNeeded();
        }

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);

        for (const select of await page.getByLabel('Region').all()) {
          const box = await select.boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }

        const outlookLabels = await section(page, 'Plastic pollution outlook to 2060')
          .locator('fieldset label')
          .all();
        const tops = await Promise.all(
          outlookLabels.map(async (label) => (await label.boundingBox())?.y ?? -1),
        );
        expect(new Set(tops.map(Math.round)).size).toBe(1);

        const countries = section(page, 'Plastic pollution by country');
        await countries.getByText('View data table').click();
        const targets = [
          ...(await page.locator('fieldset label').all()),
          ...(await countries.getByRole('columnheader').getByRole('button').all()),
        ];
        expect(targets).toHaveLength(5 + 4);
        for (const target of targets) {
          const box = await target.boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }
      },
    );
  });
});
