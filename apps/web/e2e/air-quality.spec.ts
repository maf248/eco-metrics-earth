import { expect, test, type Locator, type Page } from '@playwright/test';

import { apiHeaders } from './utils/api-env.ts';
import { CATEGORY_DESCRIPTION_SAMPLES, categoryPage } from './utils/pages';
import { structuredDataBlocks } from './utils/structuredData';

const API_BASE_URL = process.env['API_BASE_URL'] || 'http://localhost:3001/api/v1';
const PAGE_URL = '/air-quality/';
const MINUS = '−';

const SECTIONS = [
  'How clean is the air?',
  'Your country over time',
  'Who cleaned up and who got worse',
  'What worked',
  'Where does it come from?',
  'About the data',
];

const mapCard = (page: Page) => page.getByTestId('air-pollution-map');
const trendCard = (page: Page) => page.getByTestId('air-pollution-trend');
const changes = (page: Page) => page.getByTestId('air-quality-changes');
const emissions = (page: Page) => page.getByTestId('air-emissions');
const sources = (page: Page) => page.getByTestId('pm25-sources');
const selection = (page: Page) => page.getByTestId('air-pollution-selection');
const ranking = (page: Page) => page.getByTestId('air-ranking-region');
const country = (scope: Locator) => scope.getByRole('combobox', { name: 'Country' });
const chart = (scope: Locator) => scope.getByTestId('echart').locator('svg').first();
const measure = (scope: Locator, name: string) => scope.getByRole('radio', { name });

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Retries until the selection sticks: typing before hydration is lost. */
async function selectCountry(scope: Locator, query: string, expected: string): Promise<void> {
  await expect(async () => {
    await country(scope).click();
    await country(scope).fill(query);
    await country(scope).press('Enter');
    await expect(country(scope)).toHaveValue(expected, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

async function showMap(page: Page): Promise<void> {
  await mapCard(page).scrollIntoViewIfNeeded();
  await expect(chart(mapCard(page))).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => chart(mapCard(page)).locator('path').count()).toBeGreaterThan(100);
}

async function showChart(card: Locator): Promise<void> {
  await card.scrollIntoViewIfNeeded();
  await expect(chart(card)).toBeVisible({ timeout: 20_000 });
}

async function openRanking(page: Page): Promise<void> {
  await mapCard(page).getByText('View data table').click();
  await expect(ranking(page)).toBeVisible();
}

/** Clicks a toggle's option, retrying until it sticks: a click before hydration is lost. */
async function chooseMeasure(scope: Locator, name: string): Promise<void> {
  await expect(async () => {
    await scope.locator('label').filter({ hasText: name }).first().click({ timeout: 1_000 });
    await expect(measure(scope, name)).toBeChecked({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('Air quality page', () => {
  test.describe('Core render', () => {
    test(
      'should render the heading, key figures and every section in order',
      { tag: '@smoke' },
      async ({ page }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.status()).toBe(200);

        await expect(page.getByRole('heading', { name: 'Air Quality', level: 1 })).toBeVisible();
        await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(
          SECTIONS,
        );
        const figures = page.getByTestId('air-quality-key-figures');
        await expect(figures).toContainText('Dirty air takes 1.9 years off the average life.');
        await expect(figures).toContainText('99.5% of people');
        await expect(figures).toContainText(
          'Only 2 of 22 places met it, and all of them are islands.',
        );
        await expect(figures).toContainText('17% cleaner than at its worst, in 2015');
        await expect(page.getByTestId('stale-data-notice')).toHaveCount(0);
        await expect(page.getByTestId('data-unavailable')).toHaveCount(0);
      },
    );

    test('should deliver every section and one Dataset in the server-rendered HTML', async ({
      request,
    }) => {
      const html = await (await request.get(PAGE_URL)).text();

      for (const testId of [
        'air-quality-key-figures',
        'air-pollution-map',
        'air-pollution-trend',
        'air-quality-changes',
        'air-emissions',
        'pm25-sources',
        'air-quality-methodology',
      ]) {
        expect(html).toContain(`data-testid="${testId}"`);
      }
      const blocks = structuredDataBlocks(html, 'Dataset');
      expect(blocks).toHaveLength(1);
      const dataset = JSON.parse(blocks[0]);
      expect(dataset['@type']).toBe('Dataset');
      expect(dataset.isBasedOn).toHaveLength(7);
      expect(dataset.temporalCoverage).toBe('1950/2024');
    });

    test('should have the title and the description of the category', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page).toHaveTitle(categoryPage('air-quality').title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        CATEGORY_DESCRIPTION_SAMPLES['air-quality'],
      );
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    });

    test('should log no console errors while the charts mount and the theme changes', async ({
      page,
    }) => {
      const errors = collectErrors(page);
      await page.goto(PAGE_URL);
      await showMap(page);
      for (const card of [trendCard(page), emissions(page), sources(page)]) {
        await showChart(card);
      }

      await page.getByRole('button', { name: 'Toggle light/dark mode' }).click();

      expect(errors).toEqual([]);
    });
  });

  test.describe('Map', () => {
    test('should draw the map with its legend and play control', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showMap(page);

      await expect(
        mapCard(page)
          .getByRole('list', { name: /^Legend/ })
          .getByRole('listitem'),
      ).toHaveText([
        'Meets guideline (≤ 5)',
        'Slightly above (5–10)',
        'Above (10–15)',
        'High (15–25)',
        'Very high (25–35)',
        'Extreme (> 35)',
        'No data',
      ]);
      await expect(mapCard(page).getByRole('slider')).toHaveValue('2024');
      await expect(page.getByTestId('air-pollution-exposure')).toContainText('33.9%');
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    });

    test(
      'should share the selected place with the country card',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        await showMap(page);
        await openRanking(page);
        await ranking(page).getByRole('button', { name: 'Argentina' }).click();

        await expect(selection(page)).toContainText(
          'Argentina, 2024: 14.5 µg/m³, 2.9 times the WHO guideline.',
        );
        await expect(country(trendCard(page))).toHaveValue('Argentina');
        await expect(page.getByTestId('air-pollution-cost')).toContainText('9 months');

        await selection(page).getByRole('link', { name: 'See it over time' }).click();
        await expect(trendCard(page)).toBeInViewport();

        await selectCountry(trendCard(page), 'ind', 'India');
        await expect(selection(page)).toContainText('India, 2024: 44.2 µg/m³');
      },
    );

    test('should change the year range with the measure', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showMap(page);
      await chooseMeasure(mapCard(page), 'Years of life lost');

      await expect(mapCard(page).getByRole('slider')).toHaveValue('2023');
      await expect(
        mapCard(page).getByRole('heading', { name: 'Years of life lost to air pollution, 2023' }),
      ).toBeVisible();
      await expect(page.getByTestId('life-expectancy-map-attribution')).toBeVisible();
    });

    test('should play the years and pause', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showMap(page);
      const year = mapCard(page).getByRole('slider');

      await mapCard(page).getByRole('button', { name: 'Play the years' }).click();
      await expect.poll(async () => Number(await year.inputValue())).toBeGreaterThan(1999);
      await mapCard(page).getByRole('button', { name: 'Pause' }).click();
      const paused = await year.inputValue();
      await page.waitForTimeout(1_500);
      expect(await year.inputValue()).toBe(paused);
    });

    test('should rank the dirtiest places first and reverse', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showMap(page);
      await openRanking(page);
      const first = ranking(page).locator('tbody tr').first().locator('th');

      await expect(first).toHaveText('Qatar');
      await ranking(page)
        .getByRole('button', { name: /^PM2\.5/ })
        .click();
      await expect(first).toHaveText('Iceland');
    });
  });

  test.describe('Changes', () => {
    test('should list both directions with their values', async ({ page }) => {
      await page.goto(PAGE_URL);
      const falls = changes(page).getByRole('list', { name: 'Improved the most' });
      const rises = changes(page).getByRole('list', { name: 'Worsened the most' });

      await expect(falls.getByRole('listitem').first()).toContainText('Hungary');
      await expect(falls.getByRole('listitem').first()).toContainText(`${MINUS}48%`);
      await expect(rises.getByRole('listitem').first()).toContainText('Papua New Guinea');
      await expect(rises.getByRole('listitem').first()).toContainText('+175%');
      await expect(changes(page)).toContainText('at least 5 million people');
    });
  });

  test.describe('Emissions and sources', () => {
    test('should follow the pollutant and the country', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showChart(emissions(page));

      await expect(emissions(page)).toContainText('fallen 94% in the United States since 1973');
      await expect(page.getByTestId('air-emissions-change')).toContainText('World, 2022:');
      await chooseMeasure(emissions(page), 'Ammonia');
      await expect(
        emissions(page).getByRole('heading', { name: /^World: ammonia emissions/ }),
      ).toBeVisible();
      await selectCountry(emissions(page), 'chi', 'China');
      await expect(page.getByTestId('air-emissions-change')).toContainText('China, 2022:');
    });

    test('should list the sources of the chosen country, largest first', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showChart(sources(page));
      await sources(page).getByText('View data table').click();
      const rows = sources(page).locator('tbody tr');

      await expect(rows).toHaveCount(10);
      await expect(rows.first().locator('th')).toHaveText('Homes');
      await expect(rows.last().locator('th')).toHaveText('Other and unexplained');
      await selectCountry(sources(page), 'arg', 'Argentina');
      await expect(
        sources(page).getByRole('heading', { name: /^Argentina: sources of fine particles/ }),
      ).toBeVisible();
    });
  });

  test.describe('Narrow viewport (360 px)', () => {
    test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

    test('should not overflow and keep the controls 44 px tall', async ({ page }) => {
      await page.goto(PAGE_URL);
      await showMap(page);
      await openRanking(page);
      for (const card of [trendCard(page), emissions(page), sources(page)]) {
        await showChart(card);
      }

      expect(await overflow(page)).toBeLessThanOrEqual(0);
      expect(
        await ranking(page).evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(0);
      for (const control of [
        mapCard(page).getByRole('button', { name: 'Play the years' }),
        mapCard(page).locator('details summary'),
        country(trendCard(page)),
        country(emissions(page)),
        country(sources(page)),
        emissions(page).getByText('Nitrogen oxides', { exact: true }).first(),
      ]) {
        expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
      }
    });
  });

  test.describe('API', () => {
    for (const path of ['pm25', 'emissions', 'life-expectancy', 'exposure', 'sources']) {
      test(`should serve ${path} in the standard envelope`, async ({ request }) => {
        const response = await request.get(`${API_BASE_URL}/air-quality/${path}`, {
          headers: apiHeaders(),
        });

        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body.success).toBe(true);
        expect(body.data).toBeTruthy();
        expect(body.meta.source.license).toBe('CC BY 4.0');
      });
    }
  });
});
