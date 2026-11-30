import type { Metadata } from 'next';

import type { EcoCategory } from '@eco-metrics/shared';

type OpenGraph = NonNullable<Metadata['openGraph']>;
type Twitter = NonNullable<Metadata['twitter']>;

export const SITE_NAME = 'eco-metrics earth';

/** Single site description: layout default, home page and social card tagline. */
export const SITE_DESCRIPTION =
  'Explore open data on CO2, global temperature, energy, forests, oceans, air quality, endangered species, waste and water. Cited sources, free to use.';

/**
 * Site-wide social card, served by `app/og-image.png/route.tsx`.
 *
 * The `.png` path is deliberate: with `trailingSlash: true`, Next.js redirects
 * extensionless routes (including the `opengraph-image` file convention) with
 * a 308, and some social scrapers do not follow redirects for preview images.
 */
export const OG_IMAGE = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  alt: 'eco-metrics earth | Open data on climate, energy, nature, waste and water',
  type: 'image/png',
} as const;

/**
 * A category's own social card, served by `app/[category]/og-image.png/route.tsx`, with the same
 * size, type and `.png` path rule as `OG_IMAGE`.
 */
export function buildCategoryOgImage(category: EcoCategory, title: string) {
  return {
    ...OG_IMAGE,
    url: `/${category}/og-image.png`,
    alt: `${SITE_NAME} | ${title}`,
  };
}

/**
 * Next.js merges `metadata` across segments shallowly: a page that declares
 * `openGraph` or `twitter` replaces the layout's object entirely. Every
 * segment builds them through these helpers so the shared fields (type,
 * site name, image, card) are never lost.
 */
export function buildOpenGraph(fields: OpenGraph = {}): OpenGraph {
  return {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_US',
    images: [OG_IMAGE],
    ...fields,
  };
}

export function buildTwitter(fields: Twitter = {}): Twitter {
  // `twitter.images` stays unset: Next.js fills it from the Open Graph images.
  return {
    card: 'summary_large_image',
    ...fields,
  };
}
