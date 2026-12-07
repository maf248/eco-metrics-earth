import { expect, test, type Locator, type Page } from '@playwright/test';

import { apiHeaders } from './utils/api-env';
import {
  CATEGORY_DESCRIPTION_SAMPLES,
  CATEGORY_METADATA_TITLES,
  categoryPage,
} from './utils/pages';
import { structuredDataBlocks } from './utils/structuredData';

const API_BASE_URL = process.env['API_BASE_URL'] || 'http://localhost:3001/api/v1';

const PAGE_URL = '/reforestation/';
const MINUS = '−';

/**
 * The page runs on the committed fixtures: the FAOSTAT zip (the real World and country series,
 * `Last-Modified` 2 Oct 2026), the three FAO FRA 2025 charts of Our World in Data (real values, no
 * World row) and the files bundled with the API (Potapov et al., Global Mangrove Watch, the cited
 * figures), so the figures below are the real ones.
 */
const FIGURES = {
  'reforestation-key-figure-expansion': [
    /Forest\sexpansion\svs\sdeforestation,\s2015-2025/,
    /6\.78\svs\s10\.9\sMha/,
    /A\syear;\sa\snet\sloss\sof\s4\.12\sMha\sa\syear/,
  ],
  'reforestation-key-figure-planted': [
    /Planted\sforest\ssince\s1990/,
    /\+64%/,
    /From\s191\.7\sto\s314\.4\smillion\shectares,\s1990\sto\s2025/,
  ],
  'reforestation-key-figure-restoration': [
    /Restoration\sdocumented\svs\spledged/,
    /25%/,
    /252\sof\sabout\s1,000\sMha\spledged\sis\sdocumented/,
    /In\s149\scountries/,
  ],
  'reforestation-key-figure-carbon': [
    /Forests'\snet\scarbon\ssink,\s2001-2019/,
    /7\.6\sGtCO2e\sa\syear/,
    /Gross\sremovals\s15\.6\sand\sgross\semissions\s8\.1\sGtCO2e\sa\syear/,
  ],
} as const;

const SECTIONS = [
  'Planted vs natural',
  'Forest expansion by country',
  'Pledges and potential',
  'Mangroves',
] as const;

type SectionName = (typeof SECTIONS)[number];

/** A section is the region its own `<h2>` names. */
const section = (page: Page, name: SectionName) => page.getByRole('region', { name, exact: true });

const chart = (scope: Locator) => scope.getByTestId('echart').locator('svg').first();

/** The four controls that pick a country or a period, each with its own accessible name. */
const compositionCountry = (page: Page) =>
  page.getByRole('combobox', {
    name: 'Country or area for planted and natural forest',
    exact: true,
  });
const expansionCountry = (page: Page) =>
  page.getByRole('combobox', { name: 'Country for forest expansion across periods', exact: true });
const mangroveCountry = (page: Page) =>
  page.getByRole('combobox', { name: 'Country or area for mangroves', exact: true });
const periodSelect = (page: Page) =>
  page.getByRole('combobox', { name: 'Period for the forest expansion ranking', exact: true });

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
  await expect(chart(scope)).toBeVisible({ timeout: 20_000 });
  return scope;
}

/**
 * Picks a country through a combobox by typing and pressing Enter, retrying until the selection
 * sticks: typing before hydration (slower under parallel load) is lost.
 */
async function selectCountry(combobox: Locator, query: string, expected: string): Promise<void> {
  await expect(async () => {
    await combobox.click();
    await combobox.fill(query);
    await combobox.press('Enter');
    await expect(combobox).toHaveValue(expected, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

async function expectKeyFigures(page: Page): Promise<void> {
  for (const [testId, texts] of Object.entries(FIGURES)) {
    for (const text of texts) {
      await expect(page.getByTestId(testId)).toContainText(text);
    }
  }
}

/** Every key figure value is a single line box and none runs past its figure. */
async function expectValuesOnOneLine(page: Page): Promise<void> {
  const values = page.locator('[data-testid^="reforestation-key-figure-"] > p:nth-of-type(2)');
  await expect(values).toHaveCount(4);
  const metrics = await values.evaluateAll((nodes) =>
    nodes.map((node) => ({
      height: node.getBoundingClientRect().height,
      lineHeight: Number.parseFloat(getComputedStyle(node).lineHeight),
      overflow: node.scrollWidth - node.clientWidth,
    })),
  );
  for (const { height, lineHeight, overflow } of metrics) {
    expect(height).toBeLessThanOrEqual(lineHeight + 1);
    expect(overflow).toBeLessThanOrEqual(0);
  }
}

/** The sort button of a column of a table, and the header cell that carries its `aria-sort`. */
const sortButton = (table: Locator, name: RegExp) => table.getByRole('button', { name });
const sortHeader = (button: Locator) => button.locator('xpath=ancestor::th');

test.describe('Reforestation page', () => {
  test.describe('Core render', () => {
    test(
      'should render the heading, the intro, the four key figures and the four sections',
      { tag: '@smoke' },
      async ({ page }) => {
        const response = await page.goto(PAGE_URL);
        expect(response?.status()).toBe(200);

        await expect(page.getByRole('heading', { name: 'Reforestation', level: 1 })).toBeVisible();
        await expect(page.getByTestId('reforestation-intro')).toContainText(
          'Forests expand where trees are planted or regrow, and shrink where they are cleared.',
        );
        await expectKeyFigures(page);
        // The first chart is not deferred: it draws without scrolling.
        await expect(chart(section(page, SECTIONS[0]))).toBeVisible({ timeout: 20_000 });

        for (const name of SECTIONS) {
          await expect(section(page, name).getByRole('heading', { level: 2, name })).toBeVisible();
          await chartOf(page, name);
        }
      },
    );

    test('should keep every key figure value on one line at desktop width', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expectValuesOnOneLine(page);
    });

    test('should list the four figures in order', async ({ page }) => {
      await page.goto(PAGE_URL);

      const ids = await page
        .getByTestId('reforestation-key-figures')
        .getByRole('listitem')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-testid')));
      expect(ids).toEqual([
        'reforestation-key-figure-expansion',
        'reforestation-key-figure-planted',
        'reforestation-key-figure-restoration',
        'reforestation-key-figure-carbon',
      ]);
    });

    test('should show a one-line source with the linked license and keep the credit in a disclosure', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const figure = page.getByTestId('reforestation-key-figure-expansion');

      const source = figure.getByText(/^Source: FAO, Global Forest Resources Assessment 2025/);
      await expect(source).toBeVisible();
      const link = source.getByRole('link', { name: 'CC BY 4.0' });
      await expect(link).toHaveAttribute(
        'href',
        'https://www.fao.org/contact-us/terms/db-terms-of-use/en',
      );

      const credit = page.getByTestId('reforestation-key-figure-expansion-credit');
      await expect(credit).toContainText('Figure cited from the source, not modified');
      await expect(credit).toBeHidden();
      const summary = figure.getByText('Citation and terms', { exact: true });
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(credit).toBeVisible();
      await expect(credit).toContainText('The FAO has not participated in, sponsored');
      await page.keyboard.press('Space');
      await expect(credit).toBeHidden();
    });

    test('should carry the FAO no-endorsement disclaimer in the cited FRA credit and the section credits', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const disclaimer =
        'The FAO has not participated in, sponsored, approved or endorsed this use of its data.';

      await expect(page.getByTestId('reforestation-key-figure-expansion-credit')).toContainText(
        disclaimer,
      );
      await expect(page.getByTestId('forest-expansion-origin')).toContainText(disclaimer);
      await expect(page.getByTestId('forest-composition-origin')).toContainText(disclaimer);
    });

    test('should show neither the stale notice nor the unavailable state while the providers are healthy', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      await expect(chart(section(page, SECTIONS[0]))).toBeVisible({ timeout: 20_000 });
      await expect(page.getByTestId('stale-data-notice')).toHaveCount(0);
      await expect(page.getByTestId('data-unavailable')).toHaveCount(0);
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

        await expect(page.getByTestId('reforestation-intro')).toBeVisible();
        await expectKeyFigures(page);
        expect(await page.locator('main h2').allTextContents()).toEqual([
          ...SECTIONS,
          'Related topics',
        ]);
        await expect(page.getByRole('table', { includeHidden: true }).first()).toBeAttached();
      });
    });
  });

  test.describe('Planted vs natural', () => {
    test(
      'should switch between million hectares and the share of forest',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const composition = section(page, 'Planted vs natural');
        await expect(chart(composition)).toBeVisible({ timeout: 20_000 });
        await expect(composition.getByRole('radio', { name: 'Area' })).toBeChecked();
        await expect(
          composition.getByRole('heading', {
            level: 3,
            name: 'World: forest area (million hectares)',
          }),
        ).toBeVisible();

        await composition.getByText('% of forest', { exact: true }).click();

        await expect(composition.getByRole('radio', { name: '% of forest' })).toBeChecked();
        await expect(
          composition.getByRole('heading', { level: 3, name: /^World: share of planted/ }),
        ).toBeVisible();
        await expect(chart(composition)).toBeVisible();
      },
    );

    test(
      'should show another country in the chart and the table, and change no other section',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const composition = section(page, 'Planted vs natural');
        await expect(chart(composition)).toBeVisible({ timeout: 20_000 });
        await expect(compositionCountry(page)).toHaveValue('World');

        await selectCountry(compositionCountry(page), 'Brazil', 'Brazil');

        await expect(
          composition.getByRole('heading', { level: 3, name: /^Brazil: forest area/ }),
        ).toBeVisible();
        await composition.getByText('View data table').first().click();
        await expect(composition.getByRole('table').first().locator('caption')).toContainText(
          'Brazil',
        );
        await expect(expansionCountry(page)).toHaveValue('China');
        await expect(mangroveCountry(page)).toHaveValue('World');
      },
    );

    test('should list every year in the table, newest first, with the planted share', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const composition = section(page, 'Planted vs natural');

      await composition.getByText('View data table').first().click();

      const rows = composition.getByRole('table').first().locator('tbody tr');
      await expect(rows).toHaveCount(36);
      await expect(rows.first().locator('th')).toHaveText('2025');
      await expect(rows.first()).toContainText('7.6');
      await expect(rows.last().locator('th')).toHaveText('1990');
    });

    test('should show the cited plantation figure with its credit', async ({ page }) => {
      await page.goto(PAGE_URL);

      const card = page.getByTestId('reforestation-lewis-card');
      await expect(card).toContainText('45');
      await expect(card).toContainText('commercial plantations');
      await expect(card).toContainText('Natural forests would store about 42');
      await expect(card).toContainText('for the pledged mix with plantations');
      await expect(card.getByRole('heading', { level: 3 })).toHaveText(
        'Plantations in restoration pledges',
      );
      await expect(page.getByTestId('reforestation-lewis-card-credit')).toContainText(
        'Lewis et al.',
      );
    });
  });

  test.describe('Forest expansion by country', () => {
    test('should offer the periods latest first, never a bare year', async ({ page }) => {
      await page.goto(PAGE_URL);

      const labels = await periodSelect(page).locator('option').allTextContents();
      expect(labels).toEqual(['2020-2025', '2015-2020', '2010-2015', '2000-2010', '1990-2000']);
      await expect(periodSelect(page)).toHaveValue('4');
    });

    test(
      'should change the ranking title and the table when the period changes',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const expansion = await chartOf(page, 'Forest expansion by country');
        // The fixture's largest expansion (China, 1,885,000 ha a year in 2020-2025, 2,094,620 in
        // 2015-2020) is above 1 million, so the title names million hectares, never thousand.
        await expect(
          expansion.getByRole('heading', {
            level: 3,
            name: 'Countries with the largest forest expansion, 2020-2025 (million hectares a year)',
          }),
        ).toBeVisible();

        await periodSelect(page).selectOption({ label: '2015-2020' });

        await expect(
          expansion.getByRole('heading', {
            level: 3,
            name: 'Countries with the largest forest expansion, 2015-2020 (million hectares a year)',
          }),
        ).toBeVisible();
        await expect(
          expansion.getByText(
            'Showing the 15 countries with the largest forest expansion in 2015-2020',
          ),
        ).toBeAttached();
        await expect(chart(expansion)).toBeVisible();
      },
    );

    test('should rank every country with a value, with competition ranks and em dashes', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const expansion = section(page, 'Forest expansion by country');
      await expansion.getByText('View data table').first().click();

      const region = page.getByTestId('forest-expansion-region');
      const rows = region.locator('tbody tr');
      await expect(rows).toHaveCount(117);
      await expect(region.locator('caption')).toContainText(
        '117 countries reported an expansion value',
      );
      await expect(rows.first().locator('th')).toHaveText('China');
      await expect(rows.first().locator('td').nth(0)).toHaveText('1');
      // A country that reports expansion but not afforestation has an em dash for the split.
      await expect(
        rows.filter({ has: page.getByRole('rowheader', { name: 'India' }) }),
      ).toContainText('—');
      // Ties share a rank: the two countries at 31 are both ranked 31, the next one is 33.
      const ranks = await rows.locator('td:first-child').allTextContents();
      expect(new Set(ranks).size).toBeLessThan(ranks.length);
    });

    test('should show a reported zero as 0, not an em dash', async ({ page }) => {
      await page.goto(PAGE_URL);
      const expansion = section(page, 'Forest expansion by country');
      await expansion.getByText('View data table').first().click();
      await periodSelect(page).selectOption({ label: '2010-2015' });

      const brazil = page
        .getByTestId('forest-expansion-region')
        .locator('tbody tr')
        .filter({ has: page.getByRole('rowheader', { name: 'Brazil', exact: true }) });
      await expect(brazil.locator('td').nth(1)).toHaveText('0');
    });

    test(
      'should sort the table by a column and mark the sorted one',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const expansion = section(page, 'Forest expansion by country');
        await expansion.getByText('View data table').first().click();
        const region = page.getByTestId('forest-expansion-region');
        await expect(region).toBeVisible();

        const byCountry = sortButton(region, /^Country/);
        await byCountry.click();

        await expect(sortHeader(byCountry)).toHaveAttribute('aria-sort', 'ascending');
        const first = await region.locator('tbody tr').first().locator('th').textContent();
        await byCountry.click();
        await expect(sortHeader(byCountry)).toHaveAttribute('aria-sort', 'descending');
        await expect(region.locator('tbody tr').first().locator('th')).not.toHaveText(first ?? '');
      },
    );

    test('should show the expansion of another country across the periods', async ({ page }) => {
      await page.goto(PAGE_URL);
      const expansion = await chartOf(page, 'Forest expansion by country');
      await expect(expansionCountry(page)).toHaveValue('China');

      await selectCountry(expansionCountry(page), 'Brazil', 'Brazil');

      await expect(
        expansion.getByRole('heading', {
          level: 3,
          name: /^Brazil: forest expansion and deforestation by period/,
        }),
      ).toBeVisible();
      await expansion.getByText('View data table').nth(1).click();
      const table = expansion.getByRole('table').last();
      await expect(table.locator('tbody tr')).toHaveCount(5);
      await expect(table.locator('tbody tr').last()).toContainText('3,256');
    });

    test('should state that there is no world total', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('forest-expansion-notes')).toContainText(
        'There is no world total here',
      );
    });
  });

  test.describe('Pledges and potential', () => {
    test('should expose the pledge progress as a meter with its text', async ({ page }) => {
      await page.goto(PAGE_URL);

      const meter = page.getByRole('meter', { name: 'Restoration documented against pledged' });
      await expect(meter).toHaveAttribute('aria-valuenow', '252');
      await expect(meter).toHaveAttribute('aria-valuemax', '1000');
      await expect(meter).toHaveAttribute(
        'aria-valuetext',
        '252 million hectares documented of about 1,000 million pledged (25%)',
      );
      // The same sentence is in the text, so the figure never depends on the bar.
      await expect(section(page, 'Pledges and potential')).toContainText(
        '252 million hectares documented of about 1,000 million pledged (25%)',
      );
      await expect(page.getByTestId('pledge-progress-target')).toContainText(
        'Bonn Challenge target: 350 million hectares by 2030',
      );
      await expect(page.getByTestId('pledge-progress-marker')).toBeAttached();
    });

    test('should state the China share and give no regional value', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('restoration-china')).toContainText(
        'China alone reports 127.4 million hectares, about half of the documented area.',
      );
    });

    test('should show the three cited cards, each with its credit', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('restoration-cards').getByRole('listitem')).toHaveCount(3);
      for (const [id, text] of [
        ['restoration-potential-card', '215'],
        ['restoration-carbon-card', '15.6'],
        ['restoration-recovery-card', '78'],
      ] as const) {
        await expect(page.getByTestId(id)).toContainText(text);
        await expect(page.getByTestId(`${id}-credit`)).toBeVisible();
      }
    });

    test('should state the satellite view and keep it apart from the FAO figures', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('restoration-satellite-sentence')).toContainText(
        'at least 100,000 ha of tree cover in 2000 gained more than they lost',
      );
      await expect(page.getByTestId('restoration-satellite-sentence')).toContainText(
        'does not match the FAO forest figures',
      );
    });

    test('should label every tree cover bar with its signed net value in million hectares', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const pledges = await chartOf(page, 'Pledges and potential');

      const labels = chart(pledges)
        .locator('text')
        .filter({ hasText: /^[+\u2212]?\d+\.\d{2}$/ });
      await expect.poll(() => labels.count()).toBeGreaterThanOrEqual(10);
      await expect(labels.filter({ hasText: /^\+/ }).first()).toBeVisible();
      await expect(labels.filter({ hasText: new RegExp(`^${MINUS}`) }).first()).toBeVisible();
    });

    test(
      'should switch the tree cover view to the countries with a net gain',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const pledges = await chartOf(page, 'Pledges and potential');
        await expect(pledges.getByRole('radio', { name: 'All countries' })).toBeChecked();

        await pledges.getByText('Net gain only', { exact: true }).click();

        await expect(pledges.getByRole('radio', { name: 'Net gain only' })).toBeChecked();
        await expect(chart(pledges)).toBeVisible();
        await pledges.getByText('View data table').last().click();
        const result = pledges.getByRole('table').last().locator('tbody tr');
        await expect(result.first()).toBeVisible();
        await expect(result).not.toHaveCount(247);
      },
    );

    test('should mark a net gain with text, not only a color', async ({ page }) => {
      await page.goto(PAGE_URL);
      const pledges = section(page, 'Pledges and potential');
      await pledges.getByText('View data table').last().click();

      const china = pledges
        .getByRole('table')
        .last()
        .locator('tbody tr')
        .filter({ has: page.getByRole('rowheader', { name: 'China', exact: true }) });
      await expect(china).toContainText('+2,145');
      await expect(china).toContainText('Net gain');
    });
  });

  test.describe('Mangroves', () => {
    test(
      'should show the World first and another entity when it is picked',
      { tag: '@smoke' },
      async ({ page }) => {
        await page.goto(PAGE_URL);
        const mangroves = await chartOf(page, 'Mangroves');
        await expect(mangroveCountry(page)).toHaveValue('World');
        await expect(
          mangroves.getByRole('heading', { level: 3, name: /^World: mangrove extent/ }),
        ).toBeVisible();

        await selectCountry(mangroveCountry(page), 'Indonesia', 'Indonesia');

        await expect(
          mangroves.getByRole('heading', { level: 3, name: /^Indonesia: mangrove extent/ }),
        ).toBeVisible();
        // The restorable-area card is for the World whatever is selected.
        await expect(page.getByTestId('mangroves-restorable')).toContainText(
          'World: restorable mangrove area',
        );
        await expect(chart(mangroves)).toBeVisible();
      },
    );

    test('should print signed values with the real minus sign and an em dash for a year without a split', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const mangroves = section(page, 'Mangroves');
      await mangroves.getByText('View data table').click();

      const table = mangroves.getByRole('table');
      const year = (value: string) =>
        table.locator('tbody tr').filter({ has: page.getByRole('rowheader', { name: value }) });
      await expect(year('2023')).toContainText(`${MINUS}183.2`);
      await expect(year('2023')).toContainText('+1,081.4');
      await expect(year('2023')).toContainText(`${MINUS}1,264.7`);
      // 1986 has no gain and loss split: dashes for both, but the net change comes from the extent.
      await expect(year('1986')).toContainText('—');
      await expect(year('1986')).toContainText(`${MINUS}13.5`);
      await expect(table.locator('tbody')).not.toContainText('NaN');
    });

    test('should state the restorable area and that the figures are satellite classifications', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('mangroves-restorable')).toContainText('818,309 ha');
      await expect(section(page, 'Mangroves')).toContainText(
        'classifications of satellite images, with their own accuracy',
      );
    });

    test('should close with the cited tree count and its credit', async ({ page }) => {
      await page.goto(PAGE_URL);

      await expect(page.getByTestId('trees-closing-line')).toContainText('3.04 trillion trees');
      await expect(page.getByTestId('trees-closing-line')).toContainText('422 per person');
      await expect(page.getByTestId('trees-closing-line-credit')).toContainText('Crowther et al.');
    });
  });

  test.describe('Controls', () => {
    test('should give every selector and toggle its own accessible name', async ({ page }) => {
      await page.goto(PAGE_URL);
      await section(page, 'Mangroves').scrollIntoViewIfNeeded();

      // Each name resolves to exactly one control, so the four names are all different.
      for (const control of [
        compositionCountry(page),
        expansionCountry(page),
        mangroveCountry(page),
        periodSelect(page),
      ]) {
        await expect(control).toHaveCount(1);
      }
      const labelled = await page
        .getByRole('radio')
        .evaluateAll((radios) =>
          radios.map((radio) => (radio as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? ''),
        );

      expect(labelled).toEqual(expect.arrayContaining(['Area', '% of forest']));
      expect(labelled.every(Boolean)).toBe(true);
      expect(new Set(labelled).size).toBe(labelled.length);
    });

    test('should reach and operate the controls with the keyboard', async ({ page }) => {
      await page.goto(PAGE_URL);
      await expect(chart(section(page, 'Planted vs natural'))).toBeVisible({ timeout: 20_000 });

      const select = periodSelect(page);
      await select.focus();
      await page.keyboard.press('ArrowDown');

      await expect(select).toHaveValue('3');
      await expect(
        section(page, 'Forest expansion by country').getByRole('heading', {
          level: 3,
          name: /^Countries with the largest forest expansion, 2015-2020/,
        }),
      ).toBeVisible();
    });

    test('should make no network request when a control changes', async ({ page }) => {
      await page.goto(PAGE_URL);
      const expansion = await chartOf(page, 'Forest expansion by country');
      const requests: string[] = [];
      page.on('request', (request) => requests.push(request.url()));

      await periodSelect(page).selectOption({ label: '1990-2000' });
      await expect(expansion.getByRole('heading', { level: 3, name: /1990-2000/ })).toBeVisible();

      // Chart code may load on demand; no data is fetched.
      expect(requests.filter((url) => /\/api\/|:3001|\.csv|\.json(\?|$)/.test(url))).toEqual([]);
    });
  });

  test.describe('Links', () => {
    test('should link to deforestation and endangered species, and be linked from deforestation', async ({
      page,
    }) => {
      await page.goto(PAGE_URL);
      const related = page.getByTestId('related-category-links');

      await expect(related.getByRole('link', { name: /^Deforestation/ })).toHaveAttribute(
        'href',
        '/deforestation/',
      );
      await expect(related.getByRole('link', { name: /^Endangered Species/ })).toHaveAttribute(
        'href',
        '/endangered-species/',
      );

      await page.goto('/deforestation/');
      await expect(
        page.getByTestId('related-category-links').getByRole('link', { name: /^Reforestation/ }),
      ).toHaveAttribute('href', '/reforestation/');
    });

    test('should be in the home page cards', async ({ page }) => {
      await page.goto('/');

      await expect(
        page.getByRole('heading', { name: CATEGORY_METADATA_TITLES.reforestation }),
      ).toBeVisible();
      await expect(
        page.getByText(
          'How much forest is planted, which countries expand theirs, how far restoration pledges got, and how mangroves fare.',
        ),
      ).toBeVisible();
    });
  });

  test.describe('SEO', () => {
    test('should carry its title, description, canonical, one Dataset and no noindex', async ({
      page,
      request,
    }) => {
      const cp = categoryPage('reforestation');
      await page.goto(cp.url);
      await expect(page).toHaveTitle('Reforestation Data by Country | eco-metrics earth');
      await expect(page).toHaveTitle(cp.title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        CATEGORY_DESCRIPTION_SAMPLES.reforestation,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        /\/reforestation\/$/,
      );

      const html = await (await request.get(PAGE_URL)).text();
      expect(html).not.toContain('name="robots"');
      const blocks = structuredDataBlocks(html, 'Dataset');
      expect(blocks).toHaveLength(1);
      const dataset = JSON.parse(blocks[0]);
      expect(dataset.url).toMatch(/\/reforestation\/$/);
      expect(blocks[0].match(/"@type":"Dataset"/g)).toHaveLength(1);
      for (const source of [dataset.isBasedOn].flat()) {
        expect(source['@type']).toBe('CreativeWork');
      }
    });

    test('should be in the sitemap dated with its data', async ({ request }) => {
      const text = await (await request.get('/sitemap.xml')).text();
      const entry = text
        .split('<url>')
        .find((block) => block.includes('<loc>http://localhost:3000/reforestation/</loc>'));

      expect(entry).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}/);
    });
  });

  test.describe('Dependencies health', () => {
    test('should report FAOSTAT up against the fixture server', async ({ request }) => {
      const response = await request.get(`${API_BASE_URL}/health/dependencies`, {
        headers: apiHeaders(),
      });

      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body.status).toBe('ok');
      expect(body.info.faostat.status).toBe('up');
      expect(body.info.owid.status).toBe('up');
    });
  });

  test.describe('Narrow viewport (360 px)', () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test(
      'should not overflow horizontally, with the controls at least 44 px tall',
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
          periodSelect(page),
          compositionCountry(page),
          expansionCountry(page),
          mangroveCountry(page),
          section(page, 'Planted vs natural').getByRole('radio').first().locator('xpath=..'),
          section(page, 'Pledges and potential').getByRole('radio').first().locator('xpath=..'),
          section(page, 'Mangroves').locator('details summary').first(),
        ]) {
          const box = await locator.boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }
      },
    );

    test('should keep the key figures inside the viewport', { tag: '@smoke' }, async ({ page }) => {
      await page.goto(PAGE_URL);

      const box = await page.getByTestId('reforestation-key-figures').boundingBox();
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
      await expectValuesOnOneLine(page);
    });
  });
});
