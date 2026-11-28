/** The subset of a Next.js rewrite rule this one needs, so `next.config.ts` takes no deep import. */
export interface UnknownCategoryRewrite {
  source: string;
  missing: { type: 'header'; key: string }[];
  destination: string;
}

/**
 * Builds the rewrite that sends an unknown category slug to the complete not-found page.
 *
 * An unknown slug never reaches `[category]`, where a 404 raised while rendering has an empty
 * <body> that needs JavaScript. A path no route matches gets the complete not-found page.
 * Returned as an array from `rewrites()`, it runs after fixed routes and files, and before
 * dynamic routes. `%` stays out because `[category]` decodes its param: an encoded slug may be a
 * valid one.
 *
 * The `missing` header guard keeps RSC requests out. On Vercel, the RSC request of a category
 * generated on demand is routed internally as `/<slug>.rsc`, which the slug pattern matches
 * (`co2-emissions.rsc` is not followed by `/` or the end of the path). Without the guard every
 * prefetch and every client navigation to a live category would be rewritten to a 404 and fall
 * back to a document load. Next's client sends `RSC: 1` on all of them. Local `next dev` and
 * `next start` resolve RSC by header, not by the `.rsc` path, so neither Jest nor E2E can
 * reproduce the failure: `docs/deploy/vercel.md` has the post-deploy check.
 */
export function buildUnknownCategoryRewrite(categories: readonly string[]): UnknownCategoryRewrite {
  return {
    source: `/:slug((?!(?:${categories.join('|')})(?:/|$))[^/%]+)/`,
    missing: [{ type: 'header', key: 'rsc' }],
    destination: '/not-found/unknown-category/',
  };
}
