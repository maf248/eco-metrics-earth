## Why

The rewrite in `apps/web/next.config.ts` that sends unknown category slugs to the complete not-found page also catches the RSC requests of the live categories on Vercel. Every link prefetch to a live category returns a 404, and every click falls back to a full document navigation, losing client navigation and the `PendingNavigation` skeletons.

Diagnosis (production, 2026-11-28): on Vercel, an RSC request for a route generated on demand is routed internally as `/<slug>.rsc`. The rewrite's negative lookahead only excludes a category followed by `/` or the end of the path, so `co2-emissions.rsc` matches:

```
$ curl -sI -H "RSC: 1" https://eco-metrics.earth/co2-emissions/
HTTP/2 404
content-type: text/html
x-matched-path: /404
x-nextjs-rewritten-path: /not-found/unknown-category/
x-nextjs-rewritten-query: slug=co2-emissions.rsc
```

All 7 live categories are affected, for client navigation, partial prefetch and segment prefetch alike. The placeholder categories answer `200 text/x-component`, because Vercel serves their prerendered `.rsc` before rewrites. Document requests are fine, so SEO is unaffected. Local `next dev` and `next start` resolve RSC by header, not by the `.rsc` path, so neither Jest nor E2E can reproduce it; the bug has been live since the rewrite was introduced.

## What Changes

- The rewrite gains `missing: [{ type: 'header', key: 'rsc' }]`, so it applies to document requests only. Its source, destination and phase (`afterFiles`) are unchanged.
- It moves to a pure, unit-tested builder, `apps/web/src/lib/unknownCategoryRewrite.ts`, with the Vercel `.rsc` trap documented next to it.
- A post-deploy verification step is documented, since only Vercel can show the bug.
- The `static-category-pages` spec is corrected: it still listed 6 live categories and 6 placeholders, before `deforestation` went live (7 and 5).

Everything else stays: the complete not-found page for unknown slugs requested as documents, on-demand generation of the live categories, and no Suspense or streaming on `[category]`.

## Impact

- `apps/web/next.config.ts`, new `apps/web/src/lib/unknownCategoryRewrite.ts` and its unit test.
- One E2E in `apps/web/e2e/category-navigation.spec.ts`.
- Docs: `AGENTS.md` and `docs/deploy/vercel.md`.
- Capability `static-category-pages`: one MODIFIED requirement (corrected counts) and one ADDED requirement (the rewrite applies to document requests only).
- No API, shared type or dependency change.
