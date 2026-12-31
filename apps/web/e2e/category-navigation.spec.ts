import { expect, test, type Locator, type Page } from '@playwright/test';

const RSC_DELAY_MS = 1_500;
/** Sample copy can wrap one small line differently from live data. */
const SKELETON_DRIFT_PX = 28;

/** Holds the route payload of every client navigation, as a slow connection would. */
async function delayNavigationPayloads(page: Page): Promise<void> {
  await page.route(
    (url) => url.searchParams.has('_rsc') || url.pathname.includes('.segments/'),
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, RSC_DELAY_MS));
      await route.continue();
    },
  );
}

/** Upper bound of a hold: a test that never releases it cannot stall the navigation longer. */
const HOLD_LIMIT_MS = 10_000;

/**
 * Holds the route payload of every client navigation until `release` is called, or for
 * `HOLD_LIMIT_MS` at most, so a test can measure the pending state without a fixed wait.
 */
async function holdNavigationPayloads(page: Page): Promise<() => void> {
  let release = (): void => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const limit = setTimeout(release, HOLD_LIMIT_MS);
  void released.then(() => clearTimeout(limit));
  await page.route(
    (url) => url.searchParams.has('_rsc') || url.pathname.includes('.segments/'),
    async (route) => {
      await released;
      // The page may close first when the test has already failed.
      await route.continue().catch(() => undefined);
    },
  );
  return release;
}

/** The page every trip starts from: a live category, so no test depends on a placeholder. */
const START_URL = '/reforestation/';

async function gotoStart(page: Page): Promise<void> {
  await page.goto(START_URL);
  await expect(page.getByRole('heading', { level: 1, name: 'Reforestation' })).toBeVisible();
}

async function openFromStart(page: Page): Promise<void> {
  await gotoStart(page);
  await delayNavigationPayloads(page);
}

/** A trip that starts on CO2 Emissions, for the tests that go to Reforestation. */
async function openFromLiveCategory(page: Page): Promise<void> {
  await page.goto('/co2-emissions/');
  await expect(page.getByRole('heading', { level: 1, name: 'CO2 Emissions' })).toBeVisible();
  await delayNavigationPayloads(page);
}

interface SkeletonCase {
  name: string;
  slug: string;
  skeleton: string;
  content: string | RegExp;
  /** The card that holds the content, when its chart renders only once scrolled into view. */
  card?: (page: Page) => Locator;
}

function navLink(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name });
}

test.describe('Client navigation between categories', () => {
  test('shows the header and the skeletons immediately, then the page', async ({ page }) => {
    await openFromStart(page);

    await navLink(page, 'CO2 Emissions').click();

    const pending = page.getByTestId('pending-category');
    await expect(pending.getByRole('heading', { level: 1, name: 'CO2 Emissions' })).toBeVisible({
      timeout: RSC_DELAY_MS / 2,
    });
    await expect(pending.getByTestId('category-data-skeleton')).toBeVisible();
    await expect(pending.getByTestId('chart-skeleton')).toBeVisible();
    await expect(navLink(page, 'CO2 Emissions')).toHaveAttribute('aria-current', 'page');

    await expect(page).toHaveURL(/\/co2-emissions\/$/);
    await expect(pending).toHaveCount(0);
    await expect(page.getByTestId('co2-attribution')).toBeAttached();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });

  test('keeps the footer below the viewport during a navigation', async ({ page }) => {
    await openFromStart(page);
    await navLink(page, 'Global Temperature').click();

    await expect(page.getByTestId('pending-category')).toBeVisible();
    const footer = await page.getByRole('contentinfo').boundingBox();
    const viewport = page.viewportSize();
    expect(footer?.y).toBeGreaterThanOrEqual(viewport?.height ?? Number.POSITIVE_INFINITY);
  });

  test('shows the progress bar only when the navigation is slow', async ({ page }) => {
    await openFromLiveCategory(page);
    await navLink(page, 'Reforestation').click();

    await expect(page.getByTestId('navigation-progress')).toBeVisible();
    await expect(page).toHaveURL(/\/reforestation\/$/);
    await expect(page.getByTestId('navigation-progress')).toHaveCount(0);
  });

  test('shows the header when coming from a page that is not a category', async ({ page }) => {
    await page.goto('/');
    await delayNavigationPayloads(page);

    await navLink(page, 'Water Footprint').click();

    await expect(
      page.getByTestId('pending-category').getByRole('heading', { level: 1 }),
    ).toHaveText('Water Footprint', { timeout: RSC_DELAY_MS / 2 });
  });

  test('keeps one main landmark and working charts after going back', async ({ page }) => {
    await page.goto('/co2-emissions/');
    await expect(page.getByTestId('echart').locator('svg').first()).toBeVisible();

    await navLink(page, 'Reforestation').click();
    await expect(page).toHaveURL(/\/reforestation\/$/);
    await expect(page.locator('main')).toHaveCount(1);

    await page.goBack();
    await expect(page).toHaveURL(/\/co2-emissions\/$/);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('[data-testid="echart"] svg:visible').first()).toBeVisible();
  });

  test('replaces the skeletons within the good layout shift threshold', async ({ page }) => {
    await openFromStart(page);
    await page.evaluate(() => {
      const record = window as unknown as { layoutShift: number };
      record.layoutShift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number }[]) {
          record.layoutShift += entry.value;
        }
      }).observe({ type: 'layout-shift' });
    });

    await navLink(page, 'CO2 Emissions').click();
    await expect(page.getByTestId('co2-attribution')).toBeAttached();
    await expect(page.getByTestId('pending-category')).toHaveCount(0);

    const shift = await page.evaluate(
      () => (window as unknown as { layoutShift: number }).layoutShift,
    );
    expect(shift).toBeLessThan(0.1);
  });

  // One width per layout: phones (below `sm`), `sm`/`md`, `lg` (sidebar) and `xl`.
  for (const width of [360, 768, 1024, 1280]) {
    const cases: SkeletonCase[] = [
      {
        name: 'CO2 Emissions',
        slug: 'co2-emissions',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Global Temperature',
        slug: 'global-temperature',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Air Quality',
        slug: 'air-quality',
        skeleton: 'chart-skeleton',
        // The map is below the fold on phones, so its card may still hold the placeholder.
        content: /^(echart|chart-skeleton)$/,
        card: (page) => page.getByTestId('air-pollution-map'),
      },
      {
        name: 'Deforestation',
        slug: 'deforestation',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Wildfires',
        slug: 'wildfires',
        skeleton: 'chart-skeleton',
        // The map is below the fold on phones, so its card may still hold the placeholder.
        content: /^(echart|chart-skeleton)$/,
      },
      {
        name: 'Ocean Health',
        slug: 'ocean-health',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Glacier Melting',
        slug: 'glacier-melting',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Endangered Species',
        slug: 'endangered-species',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Energy Sources',
        slug: 'energy-sources',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Reforestation',
        slug: 'reforestation',
        skeleton: 'chart-skeleton',
        content: 'echart',
      },
      {
        name: 'Water Footprint',
        slug: 'water-footprint',
        skeleton: 'product-list-skeleton',
        content: width < 1024 ? 'water-footprint-cards' : 'water-footprint-table',
      },
      {
        name: 'Waste & Recycling',
        slug: 'waste-recycling',
        skeleton: 'chart-skeleton',
        // Rendered when it scrolls into view, so on phones the card may still hold the placeholder.
        content: /^(echart|chart-skeleton)$/,
        card: (page) => page.getByRole('region', { name: 'Share of municipal waste recycled' }),
      },
    ];
    for (const { name, slug, skeleton, content, card } of cases) {
      test(`lines the skeleton of ${slug} up with the page at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        // The start page is Reforestation itself, so its own trip starts on CO2 Emissions.
        if (slug === 'reforestation') {
          await page.goto('/co2-emissions/');
          await expect(
            page.getByRole('heading', { level: 1, name: 'CO2 Emissions' }),
          ).toBeVisible();
        } else {
          await gotoStart(page);
        }
        const release = await holdNavigationPayloads(page);

        // Keyboard activation: on phones the dev server's indicator covers the first item of the
        // bottom navigation, and pointer clicks on links are covered by the tests above.
        await navLink(page, name).press('Enter');
        const skeletonBlock = page.getByTestId(skeleton).first();
        await expect(skeletonBlock).toBeVisible();
        const expected = await skeletonBlock.boundingBox();
        release();

        await expect(page).toHaveURL(new RegExp(`/${slug}/$`), { timeout: 30_000 });
        await expect(page.getByTestId('pending-category')).toHaveCount(0);
        // A chart arrives with its lazy chunk: allow for a cold dev server under parallel load.
        const target = (card ? card(page) : page).getByTestId(content).first();
        await expect(target).toBeVisible({ timeout: 20_000 });

        // Polled: the skeleton has no box while the chart takes its place.
        await expect
          .poll(async () => Math.abs(((await target.boundingBox())?.y ?? 0) - (expected?.y ?? 0)))
          .toBeLessThanOrEqual(SKELETON_DRIFT_PX);
      });
    }
  }

  test('gives the fixed navigation its own view transition group', async ({ page }) => {
    await page.goto('/reforestation/');
    const name = await page
      .getByRole('navigation', { name: 'Main navigation' })
      .evaluate((nav) => getComputedStyle(nav).viewTransitionName);
    expect(name).toBe('site-nav');
  });

  test('crossfades the page when the route arrives', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'The crossfade is progressive enhancement');
    await openFromLiveCategory(page);
    await page.addStyleTag({ content: '::view-transition-group(*){animation-duration:2s}' });

    await navLink(page, 'Reforestation').click();

    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .getAnimations()
            .some((animation) =>
              (animation.effect as KeyframeEffect | null)?.pseudoElement?.includes(
                'view-transition',
              ),
            ),
        ),
      )
      .toBe(true);
  });

  test('opens the destination at the top when leaving a scrolled page', async ({ page }) => {
    await page.goto('/energy-sources/');
    await expect(page.getByTestId('echart').first()).toBeVisible();
    await delayNavigationPayloads(page);
    await page.evaluate(() => window.scrollTo({ top: 1_000, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await navLink(page, 'CO2 Emissions').click();

    await expect(page.getByTestId('pending-category')).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page).toHaveURL(/\/co2-emissions\/$/, { timeout: 30_000 });
    await expect(page.getByTestId('pending-category')).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('restores the scroll position with the back and forward buttons', async ({ page }) => {
    const scrollTo = async (top: number) => {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top);
    };
    await page.goto('/energy-sources/');
    await expect(page.getByTestId('echart').first()).toBeVisible();
    await scrollTo(600);

    await navLink(page, 'Reforestation').click();
    await expect(page).toHaveURL(/\/reforestation\/$/, { timeout: 30_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/energy-sources\/$/, { timeout: 30_000 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600);

    await scrollTo(300);
    await page.goForward();
    await expect(page).toHaveURL(/\/reforestation\/$/, { timeout: 30_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/energy-sources\/$/, { timeout: 30_000 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
  });

  test('downloads no full page payload on an idle page', async ({ page }) => {
    const payloads: number[] = [];
    page.on('response', async (response) => {
      if (new URL(response.url()).searchParams.has('_rsc')) {
        payloads.push((await response.body().catch(() => Buffer.alloc(0))).length);
      }
    });

    await page.goto('/reforestation/', { waitUntil: 'networkidle' });

    expect(payloads.filter((bytes) => bytes > 100_000)).toEqual([]);
  });

  test('follows a link to a live category without reloading the document', async ({ page }) => {
    // Hydrated before the click: an unhydrated card is a plain link that reloads the document.
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      (window as Window & { __noReload?: boolean }).__noReload = true;
    });

    await page
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: 'CO2 Emissions by Country' }) })
      .click({ position: { x: 24, y: 24 } });

    await expect(page).toHaveURL(/\/co2-emissions\/$/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { level: 1, name: 'CO2 Emissions' })).toBeVisible({
      timeout: 30_000,
    });
    expect(
      await page.evaluate(() => (window as Window & { __noReload?: boolean }).__noReload),
    ).toBe(true);
  });
});
