import { expect, test, type Locator, type Page } from '@playwright/test';

import { apiHeaders } from './utils/api-env';
import {
  CATEGORY_DESCRIPTION_SAMPLES,
  CATEGORY_METADATA_TITLES,
  categoryPage,
} from './utils/pages';

const PAGE_URL = '/endangered-species/';
const API_BASE_URL = process.env['API_BASE_URL'] || 'http://localhost:3001/api/v1';

/**
 * The GBIF and Living Planet Index fixtures are the real, unedited captures of 28 Nov 2026, so the
 * Red List figures are the real ones: 175,794 species with a category, 49,505 threatened (CR + EN
 * + VU, 28.2% of them), 951 extinct and 83 extinct in the wild. The World Bank files are trimmed to 32 rows (Madagascar leads the total with 3,191 and
 * Tuvalu has its fish count blanked by hand, so its total is missing).
 */
const KEY_FIGURES = {
  assessed: [/175,794/, /28\.2% of them are threatened/],
  threatened: [/49,505/],
  extinct: [/951/],
  'extinct-in-the-wild': [/83/],
} as const;

const SECTIONS = [
  'Key figures',
  'IUCN Red List categories',
  'Species groups',
  'Living Planet Index',
  'Threatened species by country',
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

/** Scrolls a section into view and waits for its lazily mounted chart or map. */
async function mounted(page: Page, name: SectionName): Promise<Locator> {
  const scope = section(page, name);
  await scope.scrollIntoViewIfNeeded();
  await expect(chart(scope)).toBeVisible();
  return scope;
}

async function expectKeyFigures(page: Page): Promise<void> {
  for (const [id, texts] of Object.entries(KEY_FIGURES)) {
    for (const text of texts) {
      await expect(page.getByTestId(`endangered-species-figure-${id}`)).toContainText(text);
    }
  }
}

test.describe('Endangered Species page', () => {
  test.describe('Core render', () => {
    test(
      'should render the heading, the key figures and the five sections',
      { tag: '@smoke' },
      async ({ page }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.status()).toBe(200);

        await expect(
          page.getByRole('heading', { name: 'Endangered Species', level: 1 }),
        ).toBeVisible();
        await expectKeyFigures(page);
        // The donut is the first chart and is drawn without scrolling.
        await expect(chart(section(page, 'IUCN Red List categories'))).toBeVisible();

        for (const name of SECTIONS) {
          await expect(section(page, name).getByRole('heading', { level: 2, name })).toBeVisible();
        }
        for (const name of SECTIONS.slice(2)) {
          await mounted(page, name);
        }
      },
    );

    test('should show neither the stale notice nor the unavailable state while the providers are healthy', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      await expect(chart(section(page, 'IUCN Red List categories'))).toBeVisible();
      await expect(page.getByTestId('stale-data-notice')).toHaveCount(0);
      await expect(page.getByTestId('data-unavailable')).toHaveCount(0);
    });

    test('should log no console errors while the charts mount and the theme changes', async ({
      page,
    }) => {
      const errors = collectErrors(page);
      await page.goto(PAGE_URL);
      for (const name of SECTIONS.slice(1)) {
        await mounted(page, name);
      }

      await page.getByRole('button', { name: 'Toggle light/dark mode' }).click();

      expect(errors).toEqual([]);
    });

    test('should state the publication date, what the counts cover and how the share is computed', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('endangered-species-release')).toContainText(
        'Checklist published on',
      );
      await expect(page.getByTestId('endangered-species-release')).toContainText(
        'a small share of all described species',
      );
      await expect(page.getByTestId('species-groups-methodology')).toContainText(
        'leaving out those classed as extinct or data deficient',
      );
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('should include the key figures, the legend table, every heading and the tables in the HTML', async ({
        page,
      }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.ok()).toBe(true);

        await expectKeyFigures(page);
        expect(await page.locator('main h2').allTextContents()).toEqual([...SECTIONS]);
        await expect(page.getByTestId('iucn-legend-row-LC')).toContainText('91,517');
        await expect(page.getByText('View data table')).toHaveCount(3);
        // The legend table plus the three collapsed data tables.
        await expect(page.getByRole('table', { includeHidden: true })).toHaveCount(4);
      });
    });
  });

  test.describe('IUCN categories', () => {
    test('should list the eight categories with their counts and shares in the legend table', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      const rows = {
        LC: ['Least Concern', '91,517', '52.1%'],
        NT: ['Near Threatened', '10,701'],
        VU: ['Vulnerable', '18,186'],
        EN: ['Endangered', '20,372'],
        CR: ['Critically Endangered', '10,947'],
        EW: ['Extinct in the Wild', '83', '< 0.1%'],
        EX: ['Extinct', '951', '0.5%'],
        DD: ['Data Deficient', '23,037'],
      } as const;
      await expect(page.getByTestId('iucn-legend-table').getByRole('row')).toHaveCount(9);
      for (const [code, texts] of Object.entries(rows)) {
        const row = page.getByTestId(`iucn-legend-row-${code}`);
        await expect(row).toContainText(code);
        for (const text of texts) {
          await expect(row).toContainText(text);
        }
      }
    });
  });

  test.describe('Species groups', () => {
    test(
      'should switch the chart from the percentage to extinct species and sort the table',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const groups = await mounted(page, 'Species groups');
        await expect(groups.getByRole('radio', { name: '% threatened' })).toBeChecked();
        await expect(
          groups.getByRole('heading', {
            level: 3,
            name: 'Estimated share of threatened species, by group',
          }),
        ).toBeVisible();

        await groups.getByText('Extinct species', { exact: true }).click();

        await expect(
          groups.getByRole('heading', { level: 3, name: 'Extinct species, by group' }),
        ).toBeVisible();
        await groups.getByText('View data table').click();
        const rows = groups.getByRole('table').locator('tbody tr');
        await expect(rows).toHaveCount(8);
        // Birds have the most extinct species (164): the table follows the toggle's sort.
        await expect(rows.first().locator('th')).toHaveText('Birds');
        expect(new URL(page.url()).search).toBe('');
      },
    );

    test('should mark the groups under 80% assessed with an asterisk and a footnote', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const groups = await mounted(page, 'Species groups');
      await groups.getByText('View data table').click();

      for (const name of ['Fishes*', 'Insects*', 'Plants*', 'Fungi*']) {
        await expect(groups.getByRole('rowheader', { name, exact: true })).toBeVisible();
      }
      for (const name of ['Mammals', 'Birds', 'Amphibians', 'Reptiles']) {
        await expect(groups.getByRole('rowheader', { name, exact: true })).toBeVisible();
      }
      await expect(page.getByTestId('species-groups-footnote')).toContainText(
        'Under 80% of the described species in this group have been assessed',
      );
      await expect(groups.locator('svg text', { hasText: 'Plants*' })).toBeVisible();
    });
  });

  test.describe('Living Planet Index', () => {
    test('should say what the index is and how far the World fell since 1970', async ({ page }) => {
      await page.goto(PAGE_URL);

      const description = page.getByTestId('lpi-description');
      await expect(description).toContainText('not a count of species or individuals');
      await expect(description).toContainText(
        'By 2022 the World index was about 73% lower than in 1970 (−73%).',
      );
    });

    test(
      'should add a region to the chart from the legend, and take it off again',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const lpi = await mounted(page, 'Living Planet Index');
        const legendItem = lpi.locator('svg text', { hasText: /^Africa$/ });
        await expect(legendItem).toBeVisible();
        // An item of the ECharts legend that is switched off is drawn in a muted fill, and the
        // regions start switched off while the World is on.
        const fillOf = (item: Locator) => item.getAttribute('fill');
        const world = lpi.locator('svg text', { hasText: /^World$/ });
        const off = await fillOf(legendItem);
        expect(await fillOf(world)).not.toBe(off);

        await legendItem.click();
        await expect.poll(() => fillOf(legendItem)).toBe(await fillOf(world));

        await legendItem.click();
        await expect.poll(() => fillOf(legendItem)).toBe(off);
      },
    );

    test('should list every region and the World by year, newest first', async ({ page }) => {
      await page.goto(PAGE_URL);
      const lpi = section(page, 'Living Planet Index');
      await lpi.getByText('View data table').click();

      const headers = lpi.getByRole('columnheader');
      await expect(headers).toHaveText([
        'Year',
        'World',
        'World lower',
        'World upper',
        'Africa',
        'Asia and Pacific',
        'Europe and Central Asia',
        'Latin America and the Caribbean',
        'North America',
      ]);
      const rows = lpi.getByRole('table').locator('tbody tr');
      await expect(rows).toHaveCount(53);
      await expect(rows.first().locator('th')).toHaveText('2022');
      await expect(rows.first()).toContainText('0.27');
      await expect(rows.last().locator('th')).toHaveText('1970');
    });
  });

  test.describe('Threatened species by country', () => {
    test('should show the year of the data in plain text and no year slider', async ({ page }) => {
      await page.goto(PAGE_URL);
      const map = section(page, 'Threatened species by country');

      await expect(page.getByTestId('threatened-year-notice')).toHaveText(
        'Data for 2022. The World Bank has country values for 2018 and 2022 only.',
      );
      await expect(map.getByRole('slider')).toHaveCount(0);
      await expect(map).toContainText('These are counts, not rates');
    });

    test(
      'should switch the map from the total to one group',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const map = await mounted(page, 'Threatened species by country');
        await expect(map.getByRole('radio', { name: 'Total' })).toBeChecked();
        await expect(
          map.getByRole('heading', {
            level: 3,
            name: 'Threatened species by country in 2022: total',
          }),
        ).toBeVisible();

        await map.getByText('Birds', { exact: true }).click();

        await expect(
          map.getByRole('heading', {
            level: 3,
            name: 'Threatened species by country in 2022: birds',
          }),
        ).toBeVisible();
        await expect(map.getByRole('radio', { name: 'Birds' })).toBeChecked();
        await expect(map.getByRole('status')).toHaveText(
          'Showing threatened species by country: birds',
        );
      },
    );

    test('should rank the countries as text, with a dash for a missing total', async ({ page }) => {
      await page.goto(PAGE_URL);
      const map = section(page, 'Threatened species by country');
      await map.getByText('View data table').click();

      const region = page.getByTestId('threatened-ranking-region');
      const rows = region.locator('tbody tr');
      // 25 countries and two small states of the fixture; aggregates and Kosovo (no values) are out.
      await expect(rows).toHaveCount(27);
      await expect(rows.first()).toContainText('Madagascar');
      await expect(rows.first()).toContainText('3,191');
      const tuvalu = rows.filter({ hasText: 'Tuvalu' });
      await expect(tuvalu).toContainText('—');
      await expect(region.getByText('Kosovo')).toHaveCount(0);
      await expect(region.getByText('World', { exact: true })).toHaveCount(0);
    });

    test('should select a country from the table and clear it with a second click', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const map = section(page, 'Threatened species by country');
      await map.getByText('View data table').click();
      const region = page.getByTestId('threatened-ranking-region');

      await region.getByRole('button', { name: 'Brazil' }).click();
      await expect(region.getByRole('button', { name: 'Brazil' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(region.locator('tr[aria-current="true"]')).toHaveCount(1);

      await region.getByRole('button', { name: 'Brazil' }).click();
      await expect(region.locator('tr[aria-current="true"]')).toHaveCount(0);
    });
  });

  test.describe('Data tables', () => {
    test('should give each chart a collapsed table with a distinct accessible name', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByText('View data table')).toHaveCount(3);
      const names = await page
        .getByRole('region', {
          name: /^Data table for .*, scrollable$|scrollable$/,
          includeHidden: true,
        })
        .evaluateAll((regions) => regions.map((region) => region.getAttribute('aria-label')));
      expect(new Set(names).size).toBe(3);
      for (const details of await page.locator('details').all()) {
        await expect(details).not.toHaveAttribute('open', '');
      }
    });
  });

  test.describe('Attribution', () => {
    test('should credit every provider and producer next to its block, with links', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      const redList = page.getByTestId('red-list-attribution').first();
      await expect(redList.getByRole('link', { name: 'GBIF' }).first()).toBeVisible();
      const iucn = page.getByTestId('red-list-origin').first();
      await expect(iucn).toContainText('International Union for Conservation of Nature');
      await expect(iucn).toContainText('IUCN does not endorse');
      await expect(iucn.getByRole('link', { name: /CC BY 4\.0/ })).toHaveAttribute(
        'href',
        'https://creativecommons.org/licenses/by/4.0/',
      );
      await expect(iucn.getByRole('link', { name: 'The IUCN Red List' })).toHaveAttribute(
        'href',
        'https://doi.org/10.15468/0qnb58',
      );

      await expect(
        page.getByTestId('lpi-attribution').getByRole('link', { name: 'Our World in Data' }),
      ).toHaveAttribute('href', 'https://ourworldindata.org');
      const lpi = page.getByTestId('lpi-origin');
      await expect(lpi).toContainText('World Wildlife Fund');
      await expect(lpi).toContainText('Zoological Society of London');
      await expect(lpi).toContainText('does not imply endorsement');

      await expect(
        page
          .getByTestId('threatened-attribution')
          .getByRole('link', { name: 'World Bank' })
          .first(),
      ).toBeVisible();
      await expect(page.getByTestId('threatened-origin').first()).toBeVisible();
      await expect(page.getByTestId('threatened-attribution')).toContainText('FishBase');

      for (const testId of ['red-list-attribution', 'lpi-attribution', 'threatened-attribution']) {
        await expect(
          page.getByTestId(testId).first().getByRole('link', { name: 'All data sources' }),
        ).toHaveAttribute('href', '/data-sources/');
      }
    });
  });

  test.describe('SEO', () => {
    test('should have a unique title, description, canonical URL and social tags', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      const description = CATEGORY_DESCRIPTION_SAMPLES['endangered-species'];
      await expect(page).toHaveTitle(categoryPage('endangered-species').title);
      for (const selector of [
        'meta[name="description"]',
        'meta[property="og:description"]',
        'meta[name="twitter:description"]',
      ]) {
        await expect(page.locator(selector)).toHaveAttribute('content', description);
      }
      for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
        await expect(page.locator(selector)).toHaveAttribute(
          'content',
          CATEGORY_METADATA_TITLES['endangered-species'],
        );
      }
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        /\/endangered-species\/$/,
      );
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    });

    test('should have one h1 and one h2 per section', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.locator('main h2')).toHaveText([...SECTIONS]);
    });

    test('should declare one Dataset whose isBasedOn names the origin of every section', async ({
      request,
    }) => {
      const html = await (await request.get(PAGE_URL)).text();
      const blocks = [
        ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
      ];

      expect(blocks).toHaveLength(1);
      const dataset = JSON.parse(blocks[0][1]);
      expect(dataset['@type']).toBe('Dataset');
      expect(dataset.url).toMatch(/\/endangered-species\/$/);
      expect(blocks[0][1].match(/"@type":"Dataset"/g)).toHaveLength(1);
      const sources = [dataset.isBasedOn].flat() as {
        '@type': string;
        publisher: { name: string };
      }[];
      expect(sources.every((source) => source['@type'] === 'CreativeWork')).toBe(true);
      expect(sources.map(({ publisher }) => publisher.name)).toEqual(
        expect.arrayContaining([
          'International Union for Conservation of Nature (IUCN)',
          'World Wildlife Fund and Zoological Society of London',
          'International Union for Conservation of Nature (IUCN) and UNEP-WCMC',
          'FishBase',
        ]),
      );
    });
  });

  test.describe('Dependencies health', () => {
    test('should report GBIF and the World Bank up against the fixture server', async ({
      request,
    }) => {
      const response = await request.get(`${API_BASE_URL}/health/dependencies`, {
        headers: apiHeaders(),
      });

      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body.status).toBe('ok');
      expect(body.info.gbif.status).toBe('up');
      expect(body.info['world-bank'].status).toBe('up');
    });
  });

  test.describe('Narrow viewport (360 px)', () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test(
      'should not overflow horizontally, with the toggles and table controls at least 44 px tall',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        for (const name of SECTIONS.slice(1)) {
          await mounted(page, name);
        }

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);

        for (const locator of [
          section(page, 'Species groups').getByRole('radio').first().locator('xpath=..'),
          section(page, 'Threatened species by country')
            .getByRole('radio')
            .first()
            .locator('xpath=..'),
          section(page, 'Living Planet Index').locator('details summary'),
        ]) {
          const box = await locator.boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }
      },
    );
  });
});
