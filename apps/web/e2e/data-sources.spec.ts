import { expect, test } from '@playwright/test';

import { dataSourcesPage } from './utils/pages';

const POORE_NEMECEK = 'Poore & Nemecek (2018), Science';

test.describe('Data sources page', () => {
  test.describe('Core render', () => {
    test(
      'should list the real water-footprint sources with publisher and license',
      { tag: '@smoke' },
      async ({ page }) => {
        const response = await page.goto(dataSourcesPage.url);
        expect(response?.status()).toBe(200);

        await expect(page.getByRole('heading', { name: 'Data sources', level: 1 })).toBeVisible();
        await expect(
          page.getByRole('heading', { name: 'Water footprint of products' }),
        ).toBeVisible();
        await expect(page.getByRole('link', { name: POORE_NEMECEK })).toHaveCount(1);
        await expect(page.locator('body')).toContainText('Published 2018');
        await expect(page.locator('body')).toContainText(
          'Republished by Our World in Data (CC BY 4.0)',
        );
        await expect(page.locator('body')).toContainText('CC BY 4.0');
      },
    );

    test('should list the World Bank waste dataset with its license', async ({ page }) => {
      await page.goto(dataSourcesPage.url);

      await expect(page.getByRole('heading', { name: 'Municipal waste by country' })).toBeVisible();
      const publication = page
        .getByRole('listitem')
        .filter({ has: page.getByRole('link', { name: /What a Waste 3\.0/ }) })
        .last();
      await expect(publication).toContainText('Published 2026');
      await expect(publication).toContainText('217 entries');
      await expect(publication.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute(
        'href',
        'https://creativecommons.org/licenses/by/4.0/',
      );
    });

    test('should list Our World in Data as a live provider for the CO2 emissions page', async ({
      page,
    }) => {
      await page.goto(dataSourcesPage.url);

      await expect(page.getByRole('heading', { name: 'Live data providers' })).toBeVisible();
      const providers = page.getByRole('region', { name: 'Live data providers' });
      await expect(providers.getByRole('link', { name: 'Our World in Data' })).toBeVisible();
      await expect(providers).toContainText('CO2 Emissions');
      await expect(page.getByRole('heading', { name: 'Cited publications' })).toBeVisible();
    });

    test('should list the upstream origins under Our World in Data with their licenses', async ({
      page,
    }) => {
      await page.goto(dataSourcesPage.url);

      const providers = page.getByRole('region', { name: 'Live data providers' });
      // Every provider with upstream producers has its own "Data produced by" list.
      await expect(
        providers.getByRole('heading', { name: 'Data produced by' }).first(),
      ).toBeVisible();
      for (const [producer, title, license] of [
        ['Global Carbon Project', 'Global Carbon Budget', 'CC BY 4.0'],
        [
          'Food and Agriculture Organization of the United Nations',
          'Global Forest Resources Assessment 2025',
          'CC BY 4.0',
        ],
        [
          'World Resources Institute and Google DeepMind (Global Forest Watch)',
          'Tree cover loss by dominant driver (Sims et al., 2025)',
          'CC BY 4.0',
        ],
        ['Global Wildfire Information System (GWIS)', 'Seasonal wildfire trends', 'CC BY 4.0'],
        [
          'Global Wildfire Information System (GWIS)',
          'Global Yearly Burned Area by Land Cover Type',
          'CC BY 4.0',
        ],
        ['Copernicus Climate Change Service (C3S)', 'ERA5 monthly averaged data', 'CC BY 4.0'],
        ['Met Office Hadley Centre', 'HadCRUT5', 'Open Government Licence v3.0'],
      ] as const) {
        // The producer may appear twice (the Met Office produces HadCRUT5 and HadSST).
        const origin = providers
          .getByRole('listitem')
          .filter({ hasText: producer })
          .filter({ hasText: title })
          .last();
        await expect(origin.getByRole('link', { name: title })).toBeVisible();
        await expect(origin.getByRole('link', { name: license })).toBeVisible();
      }
      await expect(providers).toContainText('Contains modified Copernicus Climate Change Service');
      await expect(providers).toContainText('Morice et al. (2021)');
    });

    test('should list GlaMBIE, the WGMS reference glaciers and the NSIDC Sea Ice Index with their citations and licenses', async ({
      page,
    }) => {
      await page.goto(dataSourcesPage.url);

      // GlaMBIE: a bundled dataset with its DOI, citation and the WGMS data policy.
      await expect(
        page.getByRole('heading', { name: 'Glacier mass change by region (GlaMBIE)' }),
      ).toBeVisible();
      await expect(page.locator('body')).toContainText('The GlaMBIE Team (2024)');
      await expect(page.locator('body')).toContainText('10.5904/wgms-glambie-2024-07');
      await expect(
        page.getByRole('link', { name: /Open access with citation/ }).first(),
      ).toHaveAttribute('href', 'https://wgms.ch/data_policy/');

      const providers = page.getByRole('region', { name: 'Live data providers' });
      // WGMS reference glaciers: the Fluctuations of Glaciers citation and DOI.
      await expect(providers).toContainText('World Glacier Monitoring Service');
      await expect(providers).toContainText('10.5904/wgms-fog-2026-02-10');
      // NSIDC Sea Ice Index: the data set citation, its DOI and the data policies page.
      await expect(providers).toContainText('National Snow and Ice Data Center');
      await expect(providers).toContainText('10.7265/a98x-0f50');
      const seaIce = providers
        .getByRole('listitem')
        .filter({ hasText: 'Sea Ice Index, Version 4' })
        .last();
      await expect(seaIce.getByRole('link', { name: 'Public domain' })).toHaveAttribute(
        'href',
        'https://nsidc.org/data/data-policies',
      );
    });

    test('should list FAOSTAT as a live provider, the Potapov and mangrove datasets and the cited publications for reforestation', async ({
      page,
    }) => {
      await page.goto(dataSourcesPage.url);

      // FAOSTAT: a live provider with its license and the date of the zip it serves (the fixture's).
      const providers = page.getByRole('region', { name: 'Live data providers' });
      const faostat = providers
        .getByRole('listitem')
        .filter({ hasText: 'Planted and naturally regenerating forest area by country' })
        .last();
      await expect(faostat).toContainText('FAOSTAT');
      await expect(faostat).toContainText('License: CC BY 4.0');
      await expect(faostat).toContainText('Last updated by the provider on Oct 2, 2026');
      await expect(faostat).toContainText('Reforestation');

      // The bundled datasets: tree cover change (Potapov et al.) and Global Mangrove Watch.
      await expect(page.locator('body')).toContainText(
        'Net tree cover change 2000 to 2020 (Potapov et al.)',
      );
      await expect(page.locator('body')).toContainText(
        'Mangrove extent, gain and loss (Global Mangrove Watch)',
      );

      // The cited publications of the restoration and closing-line cards.
      for (const citation of [
        'Restoring natural forests is the best way to remove atmospheric carbon',
        'Multidimensional tropical forest recovery',
        'Mapping tree density at a global scale',
        "Restoration Progress Report: Nature's Comeback",
        'Global potential for natural regeneration in deforested tropical regions',
      ]) {
        await expect(page.locator('body')).toContainText(citation);
      }
    });

    test('should list the OECD plastics outlook, Cottom et al., Lebreton et al. and Kaandorp et al. with their citations', async ({
      page,
    }) => {
      await page.goto(dataSourcesPage.url);

      const body = page.locator('body');
      await expect(body).toContainText(
        'Plastics use, waste and leakage (OECD Global Plastics Outlook)',
      );
      await expect(body).toContainText('Global Plastics Outlook');
      await expect(body).toContainText(
        'A local-to-global emissions inventory of macroplastic pollution',
      );
      await expect(body).toContainText('Lebreton');
      await expect(body).toContainText('Kaandorp');
    });

    test('should include the same content in the server-rendered HTML', async ({ request }) => {
      const html = await (await request.get(dataSourcesPage.url)).text();

      expect(html).toContain('Water footprint of products');
      expect(html).toContain('Poore &amp; Nemecek (2018), Science');
      expect(html).toContain('Our World in Data');
      expect(html).toContain('CC BY 4.0');
    });

    test('should have the correct title, description and canonical URL', async ({ page }) => {
      await page.goto(dataSourcesPage.url);

      await expect(page).toHaveTitle(dataSourcesPage.fullTitle);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        /\/data-sources\/$/,
      );
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        'content',
        dataSourcesPage.title,
      );
    });
  });

  test.describe('Navigation', () => {
    test('should be reachable from the footer', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('contentinfo').getByRole('link', { name: 'Data sources' }).click();

      await expect(page).toHaveURL(/\/data-sources\/$/);
      await expect(page.getByRole('heading', { name: 'Data sources', level: 1 })).toBeVisible();
    });

    test('should be reachable from the water-footprint note', async ({ page }) => {
      await page.goto('/water-footprint/');
      await page.getByRole('link', { name: 'All data sources' }).click();

      await expect(page).toHaveURL(/\/data-sources\/$/);
    });
  });
});
