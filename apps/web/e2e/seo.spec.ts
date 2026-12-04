import { test, expect } from '@playwright/test';

import {
  homePage,
  categoryPage,
  CATEGORY_SLUGS,
  LIVE_CATEGORY_SLUGS,
  CATEGORY_DESCRIPTION_SAMPLES,
} from './utils/pages';
import { structuredDataBlocks } from './utils/structuredData';

/** Last row of `fixtures/nsidc/*_seaice_extent_daily_v4.0.csv`: the data date of the glacier melting page. */
const SEA_ICE_LATEST_DATE = '2026-12-01';

test.describe('Trailing slash enforcement', () => {
  test('should add trailing slash when navigating without one', async ({ page }) => {
    await page.goto('/reforestation');
    await expect(page).toHaveURL('/reforestation/');
  });
});

test.describe('Home page metadata', () => {
  test('should have correct <title>', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(homePage.title);
  });

  test('should have correct meta description', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      homePage.description,
    );
  });

  test('should have Open Graph tags', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      homePage.title,
    );
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      homePage.description,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      'http://localhost:3000/',
    );
  });

  test('should have Twitter card tags', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
      'content',
      homePage.title,
    );
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
      'content',
      homePage.description,
    );
  });
});

test.describe('Category page metadata', () => {
  test('should have dynamic <title> template', async ({ page }) => {
    const cp = categoryPage('reforestation');
    await page.goto(cp.url);
    await expect(page).toHaveTitle(cp.title);
  });

  test('should have a unique meta description per category', async ({ page }) => {
    const descriptions: string[] = [];
    for (const slug of [
      'reforestation',
      'air-quality',
      'co2-emissions',
      'global-temperature',
      'deforestation',
      'ocean-health',
      'glacier-melting',
      'plastic-pollution',
      'endangered-species',
      'energy-sources',
      'waste-recycling',
    ] as const) {
      await page.goto(categoryPage(slug).url);
      const meta = page.locator('meta[name="description"]');
      await expect(meta).toHaveAttribute('content', CATEGORY_DESCRIPTION_SAMPLES[slug]);
      descriptions.push((await meta.getAttribute('content')) ?? '');
    }
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  test('should have canonical link with trailing slash', async ({ page }) => {
    const cp = categoryPage('reforestation');
    await page.goto(cp.url);
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute('href', /\/reforestation\/$/);
  });

  test('should have a canonical link with trailing slash on the privacy page', async ({ page }) => {
    await page.goto('/privacy/');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/privacy\/$/);
  });

  test('should have dynamic Open Graph tags on category page', async ({ page }) => {
    const cp = categoryPage('reforestation');
    await page.goto(cp.url);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', cp.heading);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      /\/reforestation\/$/,
    );
  });

  test('should have dynamic Twitter tags on category page', async ({ page }) => {
    const cp = categoryPage('reforestation');
    await page.goto(cp.url);
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', cp.heading);
  });
});

const SOCIAL_CARD_PAGES = [
  { name: 'home page', url: homePage.url, card: 'http://localhost:3000/og-image.png' },
  {
    name: 'category page',
    url: categoryPage('reforestation').url,
    card: 'http://localhost:3000/reforestation/og-image.png',
  },
];

test.describe('Social card metadata', () => {
  for (const { name, url, card } of SOCIAL_CARD_PAGES) {
    test(`should declare the shared Open Graph fields and social card on the ${name}`, async ({
      page,
    }) => {
      await page.goto(url);
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
      await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
        'content',
        'eco-metrics earth',
      );
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', card);
      await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
        'content',
        '1200',
      );
      await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute(
        'content',
        '630',
      );
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /\S/);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      );
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', card);
    });
  }

  for (const path of [
    '/og-image.png',
    '/co2-emissions/og-image.png',
    '/reforestation/og-image.png',
  ]) {
    test(`should serve ${path} as a PNG without a redirect`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toBe('image/png');
    });
  }

  test('should declare the PNG apple touch icon', async ({ page, request }) => {
    await page.goto(homePage.url);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      'href',
      '/icons/apple-touch-icon.png',
    );
    const response = await request.get('/icons/apple-touch-icon.png');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
  });
});

test.describe('Sitemap.xml', () => {
  test('should return 200 with valid XML', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    const contentType = response.headers()['content-type'];
    expect(contentType).toMatch(/xml/);
    const text = await response.text();
    expect(text).toContain('<?xml');
    expect(text).toContain('<urlset');
  });

  test('should list the home, the live categories, data sources and privacy', async ({
    request,
  }) => {
    const response = await request.get('/sitemap.xml');
    const text = await response.text();
    // Home page + one entry per live category page + data sources + privacy
    const urlCount = (text.match(/<url>/g) || []).length;
    expect(urlCount).toBe(3 + LIVE_CATEGORY_SLUGS.length);
    // Placeholder categories are noindex, so only live ones are listed, with a trailing slash
    for (const slug of CATEGORY_SLUGS) {
      const listed = text.includes(`/${slug}/</loc>`);
      expect(listed).toBe(LIVE_CATEGORY_SLUGS.includes(slug));
    }
    // Home page entry
    expect(text).toContain('<loc>http://localhost:3000/</loc>');
    expect(text).toContain('<loc>http://localhost:3000/data-sources/</loc>');
    expect(text).toContain('<loc>http://localhost:3000/privacy/</loc>');
  });

  test('should date entries with their data, never the request time', async ({ request }) => {
    const text = await (await request.get('/sitemap.xml')).text();
    const entry = (path: string) =>
      text
        .split('<url>')
        .find((block) => block.includes(`<loc>http://localhost:3000${path}</loc>`));
    const lastmod = (path: string) => entry(path)?.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    const today = new Date().toISOString().slice(0, 10);

    // CO2 has a provider date; water footprint's is the last change of its data file.
    expect(lastmod('/co2-emissions/')).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(lastmod('/co2-emissions/')?.slice(0, 10)).not.toBe(today);
    expect(lastmod('/water-footprint/')).toMatch(/^\d{4}-\d{2}-\d{2}/);
    // Glacier melting is dated by its newest data: the latest day of the sea ice fixtures.
    expect(lastmod('/glacier-melting/')?.slice(0, 10)).toBe(SEA_ICE_LATEST_DATE);
  });
});

test.describe('Robots meta', () => {
  test('should mark a placeholder category as noindex, follow', async ({ request }) => {
    const html = await (await request.get('/reforestation/')).text();
    expect(html).toContain('name="robots" content="noindex, follow"');
    expect(html).toContain('rel="canonical"');
  });

  for (const path of [
    '/',
    '/co2-emissions/',
    '/air-quality/',
    '/ocean-health/',
    '/glacier-melting/',
    '/plastic-pollution/',
    '/deforestation/',
    '/endangered-species/',
    '/data-sources/',
    '/privacy/',
  ]) {
    test(`should leave ${path} indexable`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      expect(html).not.toContain('name="robots"');
    });
  }
});

test.describe('Home page structured data', () => {
  test('should declare the WebSite and its Organization', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const json = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)?.[1] ?? '{}';
    const graph = JSON.parse(json)['@graph'] as Record<string, unknown>[];
    const website = graph.find((node) => node['@type'] === 'WebSite');
    const organization = graph.find((node) => node['@type'] === 'Organization');

    expect(website).toMatchObject({ name: 'eco-metrics earth', url: 'http://localhost:3000/' });
    expect(organization?.logo).toMatch(/^http:\/\/localhost:3000\/.+\.png$/);
    expect(website?.publisher).toEqual({ '@id': organization?.['@id'] });
  });
});

test.describe('Breadcrumbs and data catalog', () => {
  for (const { path, name } of [
    { path: '/co2-emissions/', name: 'CO2 Emissions' },
    { path: '/water-footprint/', name: 'Water Footprint' },
    { path: '/data-sources/', name: 'Data sources' },
    { path: '/privacy/', name: 'Privacy' },
  ]) {
    test(`should declare the breadcrumb of ${path}`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      const blocks = structuredDataBlocks(html, 'BreadcrumbList');

      expect(blocks).toHaveLength(1);
      expect(JSON.parse(blocks[0]).itemListElement[1]).toMatchObject({
        position: 2,
        name,
        item: `http://localhost:3000${path}`,
      });
    });
  }

  test('should declare no structured data on a placeholder', async ({ request }) => {
    const html = await (await request.get('/reforestation/')).text();
    expect(html).not.toContain('application/ld+json');
  });

  test('should declare the catalog that the datasets name', async ({ request }) => {
    const catalogHtml = await (await request.get('/data-sources/')).text();
    const pageHtml = await (await request.get('/co2-emissions/')).text();
    const catalogs = structuredDataBlocks(catalogHtml, 'DataCatalog');
    const [dataset] = structuredDataBlocks(pageHtml, 'Dataset');

    expect(catalogs).toHaveLength(1);
    expect(JSON.parse(dataset).includedInDataCatalog['@id']).toBe(JSON.parse(catalogs[0])['@id']);
    expect(structuredDataBlocks(catalogHtml, 'Dataset')).toHaveLength(0);
  });
});

test.describe('Response headers and locale', () => {
  test('should declare og:locale and not announce the framework', async ({ request }) => {
    const response = await request.get('/');

    expect(await response.text()).toContain('property="og:locale" content="en_US"');
    expect(response.headers()['x-powered-by']).toBeUndefined();
  });
});

test.describe('Robots.txt', () => {
  test('should return 200 with correct directives', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text.match(/^User-Agent: \*$/gim)).toHaveLength(1);
    expect(text).toContain('Allow: /');
    expect(text).not.toContain('Disallow');
    expect(text).toContain('Sitemap:');
  });
});

test.describe('PWA manifest', () => {
  test('should return 200 with valid JSON', async ({ request }) => {
    const response = await request.get('/manifest.webmanifest');
    expect(response.status()).toBe(200);
    const contentType = response.headers()['content-type'];
    expect(contentType).toMatch(/json/);
    const json = await response.json();
    expect(json.name).toBe('eco-metrics earth');
    expect(json.display).toBe('standalone');
    expect(json.theme_color).toBe('#10b981');
    expect(Array.isArray(json.icons)).toBe(true);
    expect(json.icons.length).toBeGreaterThanOrEqual(1);
  });

  test('should declare separate "any" and "maskable" icons', async ({ request }) => {
    const response = await request.get('/manifest.webmanifest');
    const json = await response.json();
    const purposes = json.icons.map((icon: { purpose: string }) => icon.purpose);
    expect(purposes).toContain('any');
    expect(purposes).toContain('maskable');
    expect(purposes.every((purpose: string) => ['any', 'maskable'].includes(purpose))).toBe(true);
  });
});

test.describe('Complete HTML on direct visits', () => {
  for (const { path, heading, content } of [
    { path: '/', heading: 'Environmental data, made readable', content: 'href="/data-sources/"' },
    { path: '/co2-emissions/', heading: 'CO2 Emissions', content: '"@type":"Dataset"' },
    { path: '/energy-sources/', heading: 'Energy Sources', content: '"@type":"Dataset"' },
    { path: '/waste-recycling/', heading: 'Waste &amp; Recycling', content: '"@type":"Dataset"' },
    { path: '/ocean-health/', heading: 'Ocean Health', content: '"@type":"Dataset"' },
    { path: '/glacier-melting/', heading: 'Glacier Melting', content: '"@type":"Dataset"' },
    { path: '/plastic-pollution/', heading: 'Plastic Pollution', content: '"@type":"Dataset"' },
    { path: '/deforestation/', heading: 'Deforestation', content: '"@type":"Dataset"' },
    {
      path: '/endangered-species/',
      heading: 'Endangered Species',
      content: '"@type":"Dataset"',
    },
    { path: '/air-quality/', heading: 'Air Quality', content: '"@type":"Dataset"' },
    { path: '/reforestation/', heading: 'Reforestation', content: 'coming soon' },
  ]) {
    test(`should deliver ${path} complete and visible without JavaScript`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      const footer = html.indexOf('<footer');

      expect(html.indexOf(heading)).toBeGreaterThan(-1);
      expect(html.indexOf('<h1')).toBeLessThan(footer);
      expect(html.indexOf(content)).toBeGreaterThan(-1);
      expect(html.indexOf(content)).toBeLessThan(footer);
      expect(html).not.toMatch(/<div hidden id="S:/);
      expect(html).not.toContain('aria-busy="true"');
      expect(html.match(/<main[\s>]/g)).toHaveLength(1);
    });
  }

  test('should deliver the 404 of an unknown slug complete without JavaScript', async ({
    request,
  }) => {
    const response = await request.get('/unknown-category/');
    const html = await response.text();

    expect(response.status()).toBe(404);
    expect(html).toContain('name="robots" content="noindex"');
    expect(html).toContain('find that...');
    expect(html.indexOf('find that...')).toBeLessThan(html.indexOf('<footer'));
    expect(html).not.toContain('__next_error__');
  });
});
