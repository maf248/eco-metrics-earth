/**
 * Slug of the one prerendered shell of `[category]` when every category has live data (Next
 * rejects a `generateStaticParams` that returns nothing). It is not an `EcoCategory`, so the page
 * answers it with `notFound()`: it renders a 404 and never calls the BFF, which keeps `next build`
 * independent of the API. Real requests never reach it (the unknown-slug rewrite is built from
 * `ECO_CATEGORIES`), and the sitemap and the links never mention it.
 */
export const PRERENDER_FALLBACK_SLUG = '__fallback__';
