import { expect, test, type Locator, type Page } from '@playwright/test';

import { apiHeaders } from './utils/api-env.ts';
import { CATEGORY_DESCRIPTION_SAMPLES, categoryPage } from './utils/pages';
import { structuredDataBlocks } from './utils/structuredData';

const API_BASE_URL = process.env['API_BASE_URL'] || 'http://localhost:3001/api/v1';
const PAGE_URL = '/wildfires/';

/** The fixtures keep the real World values; see `e2e/fixtures/owid/README.md`. */
const LATEST = 'In 2025, 265 million hectares burned worldwide. In 2024, it was 351 million.';
const HIGHEST = 'The highest year since 2012 was 2015, with 444 million hectares.';

/** A section is the region its own `<h2>` names. */
const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const burnedArea = (page: Page) => section(page, 'Burned area by country');
const yearSoFar = (page: Page) => section(page, 'The year so far');
const whatBurns = (page: Page) => section(page, 'What burns');
const emissions = (page: Page) => section(page, 'CO2 from wildfires');
const mapSvg = (page: Page) => burnedArea(page).getByTestId('echart').first().locator('svg');
const ranking = (page: Page) => page.getByTestId('burned-area-ranking-region');
const selection = (page: Page) => page.getByTestId('burned-area-selection');
const country = (scope: Locator) => scope.getByRole('combobox');

/** Collects console errors and uncaught page errors for the lifetime of the page. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Selects a country by typing, retrying until it sticks: typing before hydration is lost. */
async function selectCountry(scope: Locator, name: string): Promise<void> {
  await expect(async () => {
    await country(scope).click();
    await country(scope).fill(name);
    await country(scope).press('Enter');
    await expect(country(scope)).toHaveValue(name, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

/** Scrolls the map into view and waits for its countries (lazily loaded). */
async function showMap(page: Page): Promise<void> {
  await selection(page).scrollIntoViewIfNeeded();
  await expect(mapSvg(page)).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => mapSvg(page).locator('path').count()).toBeGreaterThan(100);
}

/** Scrolls a section to its last chart and waits for it to draw. */
async function showChart(scope: Locator): Promise<void> {
  await scope.getByText('View data table').last().scrollIntoViewIfNeeded();
  await expect(scope.getByTestId('echart').last().locator('svg')).toBeVisible({ timeout: 20_000 });
}

async function openRanking(page: Page): Promise<void> {
  await burnedArea(page).getByText('View data table').first().click();
  await expect(ranking(page)).toBeVisible();
}

const overflow = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('Wildfires page', () => {
  test.describe('Core render', () => {
    test(
      'should render the question, the key figures and the four sections without overflow',
      { tag: '@smoke' },
      async ({ page }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.status()).toBe(200);

        await expect(page.getByRole('heading', { name: 'Wildfires', level: 1 })).toBeVisible();
        await expect(
          page.getByText('How much land burns each year, where, and what burns?'),
        ).toBeVisible();
        await expect(page.getByTestId('wildfires-key-figures').locator('p')).toHaveText([
          LATEST,
          HIGHEST,
        ]);
        for (const scope of [burnedArea(page), yearSoFar(page), whatBurns(page), emissions(page)]) {
          await expect(scope.getByRole('heading', { level: 2 })).toBeVisible();
        }
        await showMap(page);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
      },
    );

    test('should be healthy and log no errors while the charts mount and the theme changes', async ({
      page,
    }) => {
      const errors = collectErrors(page);
      await page.goto(PAGE_URL);
      await showMap(page);
      for (const scope of [burnedArea(page), yearSoFar(page), emissions(page)]) {
        await showChart(scope);
      }

      await page.getByRole('button', { name: 'Toggle light/dark mode' }).click();

      await expect(page.getByTestId('stale-data-notice')).toHaveCount(0);
      await expect(page.getByTestId('data-unavailable')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('should deliver the figures, the tables and the methodology in the server HTML, in order', async ({
      request,
    }) => {
      const html = await (await request.get(PAGE_URL)).text();

      const positions = [
        'data-testid="wildfires-key-figures"',
        'id="burned-area-heading"',
        'data-testid="burned-area-ranking-region"',
        'id="year-to-date-heading"',
        'id="land-cover-heading"',
        'id="wildfire-emissions-heading"',
        'data-testid="wildfires-methodology"',
        'data-testid="related-category-links"',
      ].map((marker) => html.indexOf(marker));
      expect(positions.every((position) => position > -1)).toBe(true);
      expect([...positions].sort((a, b) => a - b)).toEqual(positions);
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(html).toContain('Land that burns twice in a year counts twice.');
    });

    test('should declare its metadata and one Dataset', async ({ page, request }) => {
      await page.goto(PAGE_URL);
      await expect(page).toHaveTitle(categoryPage('wildfires').title);
      await expect(page).toHaveTitle('Wildfire Area Burned by Country | eco-metrics earth');
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        CATEGORY_DESCRIPTION_SAMPLES.wildfires,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/wildfires\/$/);

      const blocks = structuredDataBlocks(await (await request.get(PAGE_URL)).text(), 'Dataset');
      expect(blocks).toHaveLength(1);
      expect(JSON.parse(blocks[0])).toMatchObject({
        '@type': 'Dataset',
        name: 'Wildfires: area burned and CO2 emissions by country',
        temporalCoverage: '2002/2026',
      });
    });

    test('should link to its related pages', async ({ page }) => {
      await page.goto(PAGE_URL);

      const related = page.getByTestId('related-category-links');
      for (const [name, href] of [
        ['Deforestation', '/deforestation/'],
        ['CO2 Emissions', '/co2-emissions/'],
        ['Air Quality', '/air-quality/'],
      ] as const) {
        await expect(related.getByRole('link', { name })).toHaveAttribute('href', href);
      }
    });
  });

  test.describe('Narrow viewport (360 px)', () => {
    test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

    test(
      'should not overflow and keep the controls at least 44 px tall',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        await showMap(page);
        await openRanking(page);
        for (const scope of [burnedArea(page), yearSoFar(page), emissions(page)]) {
          await showChart(scope);
        }

        expect(await overflow(page)).toBeLessThanOrEqual(0);
        expect(
          await ranking(page).evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThanOrEqual(0);
        for (const control of [
          burnedArea(page).getByText('Hectares', { exact: true }).first(),
          country(burnedArea(page)),
          country(yearSoFar(page)),
          country(emissions(page)),
          whatBurns(page).locator('details summary'),
        ]) {
          expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
        }
      },
    );
  });

  test.describe('Burned area by country', () => {
    test(
      'should switch the map, the legend, the ranking and the bars to hectares',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        await showMap(page);
        await openRanking(page);
        await expect(ranking(page).locator('tbody tr').first()).toContainText('South Sudan23.12%');

        await burnedArea(page).getByText('Hectares', { exact: true }).first().click();

        await expect(
          burnedArea(page).getByRole('heading', { name: 'Hectares burned, 2025' }),
        ).toBeVisible();
        await expect(burnedArea(page).getByText('≥ 10 million')).toBeVisible();
        await expect(ranking(page).locator('tbody tr').first()).toContainText(
          'Australia35,686,836',
        );
        await expect(
          burnedArea(page).getByRole('heading', {
            name: 'World: area burned each year (million hectares)',
          }),
        ).toBeVisible();
      },
    );

    test('should move the map and the ranking with the year slider', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showMap(page);
      await openRanking(page);

      const slider = burnedArea(page).getByRole('slider');
      await slider.focus();
      await slider.press('Home');

      await expect(
        burnedArea(page).getByRole('heading', { name: 'Share of land burned, 2012' }),
      ).toBeVisible();
      await expect(
        page.getByRole('table', { name: 'Places ranked by share of land burned, 2012' }),
      ).toBeVisible();
    });

    test('should share the place between the ranking, the sentence and the bars, and clear it', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      await showMap(page);
      await openRanking(page);
      const spain = ranking(page).getByRole('button', { name: 'Spain' });

      await spain.click();

      await expect(selection(page)).toHaveText(
        'Spain, 2025: 397,253 hectares burned, 0.79% of its land.',
      );
      await expect(country(burnedArea(page))).toHaveValue('Spain');
      await expect(ranking(page).getByRole('button', { name: 'World' })).toHaveCount(0);
      // The other sections keep their own place.
      await expect(country(yearSoFar(page))).toHaveValue('World');

      await spain.click();
      await expect(country(burnedArea(page))).toHaveValue('World');
    });
  });

  test.describe('The year so far', () => {
    test('should compare the year with the one before, for the World and a country', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      await showChart(yearSoFar(page));
      const sentence = page.getByTestId('year-to-date-sentence');

      await expect(yearSoFar(page)).toContainText('The 2026 data goes up to week 49.');
      await expect(sentence).toHaveText(
        'World: by week 49, 225 million hectares had burned in 2026 and 254 million hectares in 2025.',
      );

      await selectCountry(yearSoFar(page), 'Spain');

      await expect(sentence).toHaveText(
        'Spain: by week 49, 262,834 hectares had burned in 2026 and 397,253 hectares in 2025.',
      );
      await yearSoFar(page).getByText('View data table').click();
      const rows = yearSoFar(page).locator('tbody tr');
      await expect(rows).toHaveCount(52);
      await expect(rows.first()).toContainText('—');
    });
  });

  test.describe('What burns and CO2', () => {
    test('should list the share of each type of land', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('land-cover-shares').getByRole('listitem')).toHaveText([
        '43% Savannas',
        '43% Shrublands and grasslands',
        '7% Forests',
        '7% Croplands',
      ]);
      await expect(whatBurns(page)).toContainText('different satellite measurement');
    });

    test('should show the CO2 of the selected country', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showChart(emissions(page));
      await emissions(page).getByText('View data table').click();
      const latest = emissions(page).locator('tbody tr').first();
      await expect(latest).toHaveText('20254,620');

      await selectCountry(emissions(page), 'Canada');

      await expect(latest).toHaveText('2025741');
    });
  });

  test.describe('Credits and API', () => {
    test('should credit the provider and the producers next to each section', async ({ page }) => {
      await page.goto(PAGE_URL);

      for (const id of ['burned-area', 'year-to-date', 'land-cover', 'emissions']) {
        const line = page.getByTestId(`${id}-attribution`);
        await expect(line.getByRole('link', { name: 'Our World in Data' })).toHaveAttribute(
          'href',
          'https://ourworldindata.org',
        );
        await expect(line).toContainText('Global Wildfire Information System (GWIS)');
        await expect(line.getByRole('link', { name: 'CC BY 4.0' }).first()).toBeVisible();
        await expect(line).toContainText('Adapted by eco-metrics earth.');
      }
      await expect(page.getByTestId('burned-area-attribution')).toContainText('FAOSTAT');
    });

    test('should serve the four endpoints from the fixtures', async ({ request }) => {
      for (const [path, expected] of [
        ['burned-area', { startYear: 2012, endYear: 2025 }],
        ['year-to-date', { year: 2026, previousYear: 2025, lastWeek: 49 }],
        ['land-cover', { startYear: 2002, endYear: 2025 }],
        ['emissions', { startYear: 2003, endYear: 2025 }],
      ] as const) {
        const response = await request.get(`${API_BASE_URL}/wildfires/${path}`, {
          headers: apiHeaders(),
        });

        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body.meta.stale).not.toBe(true);
        expect(body.data).toMatchObject(expected);
      }
    });
  });
});
