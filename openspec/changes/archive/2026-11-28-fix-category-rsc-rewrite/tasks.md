## 1. Rewrite builder

- [x] 1.1 Create `apps/web/src/lib/unknownCategoryRewrite.ts` exporting `buildUnknownCategoryRewrite(categories: readonly string[])`: a pure function returning `{ source, missing, destination }` with the current source (`/:slug((?!(?:<categories joined by |>)(?:/|$))[^/%]+)/`), the current destination (`/not-found/unknown-category/`) and `missing: [{ type: 'header', key: 'rsc' }]`, typed with a small local interface. Move the comment from `next.config.ts` and add the Vercel `.rsc` trap and why local runs cannot show it.
- [x] 1.2 In `apps/web/next.config.ts`, return `[buildUnknownCategoryRewrite(Object.values(ECO_CATEGORIES))]` from `rewrites()`, importing the helper by relative path. Keep the array form (`afterFiles`) and the existing relative import of `ECO_CATEGORIES`.

## 2. Tests

- [x] 2.1 Create `apps/web/__tests__/lib/unknownCategoryRewrite.test.ts` (Jest `it`): `missing` is exactly `[{ type: 'header', key: 'rsc' }]` and the destination is unchanged; the `:slug` pattern, compiled as Next does (`next/dist/compiled/path-to-regexp`, else the inner regex in `^(?:…)$`), matches `unknown-category` and `foo`, matches no `Object.values(ECO_CATEGORIES)` slug and does not match `%63o2-emissions`; and `co2-emissions.rsc` IS matched, with a comment saying this is why the header guard is required.
- [x] 2.2 In `apps/web/e2e/category-navigation.spec.ts`, add an untagged test: on `/`, set `window.__noReload = true`, follow a link to a live category, wait for its `<h1>`, and assert the marker is still set.
- [x] 2.3 Confirm, unchanged, `__tests__/app/[category]/page.test.tsx` (unknown slug calls `notFound()` with no data request), `__tests__/lib/isEcoCategory.test.ts` and `e2e/seo.spec.ts` (complete 404 without JavaScript).

## 3. Docs

- [x] 3.1 `AGENTS.md`, section "Category pages must not stream their data": one or two sentences on the trap (on Vercel, the RSC request of an on-demand category is routed as `/<slug>.rsc`, which the slug pattern matches, so the rewrite carries `missing` on the `rsc` header and applies to documents only; local servers cannot reproduce it) and the new helper in the `lib/` list of the structure tree.
- [x] 3.2 `docs/deploy/vercel.md`: a post-deploy check. On production, `curl -s -o /dev/null -w '%{http_code} %{content_type}\n' -H 'RSC: 1' https://eco-metrics.earth/co2-emissions/` prints `200 text/x-component`. On the develop preview (Vercel Authentication), DevTools → Network shows the `?_rsc=` requests to categories with status 200 before the PR to `main` is opened.

## 4. Gates

- [x] 4.1 `npm run format:check`, `npm run lint`, `npm run build`, `npm run test`, `npm run e2e` and `npx openspec validate fix-category-rsc-rewrite --strict`, all green with zero warnings.
