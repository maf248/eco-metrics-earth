## Approach

Add `missing: [{ type: 'header', key: 'rsc' }]` to the unknown-category rewrite, so it applies to document requests only.

Next's client sends `RSC: 1` on every RSC request: navigation (`router-reducer/fetch-server-response.js`) and every prefetch kind (`segment-cache/cache.js`, three call sites), in Next 16.4.6. Vercel's `/<slug>.rsc` routing is derived from those requests, so the header condition covers them all without depending on the platform's internal suffix naming.

### Next.js documentation (16.4.6)

`node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/rewrites.md`:

- "Both the `source` and all `has` items must match and all `missing` items must not match for the rewrite to be applied." `value` is optional: without it, any value matches.
- `afterFiles` rewrites (the array form used here) are checked against `source`, `has` and `missing`.
- `missing` exists since v13.3.0.

The docs do not state header key case; `next/dist/shared/lib/router/utils/prepare-destination.js` lowercases the key before reading `req.headers`, so `rsc` is correct.

### Code structure

- `apps/web/src/lib/unknownCategoryRewrite.ts` exports `buildUnknownCategoryRewrite(categories: readonly string[])`, a pure function returning `{ source, missing, destination }`, typed with a small local interface (no deep import from `next/dist`).
- The explanatory comment moves there from `next.config.ts` and adds the Vercel `.rsc` trap.
- `next.config.ts` returns `[buildUnknownCategoryRewrite(Object.values(ECO_CATEGORIES))]` from `rewrites()`. The categories are passed in because `next.config.ts` loads outside the app's path aliases and already imports `ECO_CATEGORIES` by relative path; it imports the helper by relative path too, like `contentSecurityPolicy`.

### Behavior

| Request                   | Before (Vercel)          | After                              |
| ------------------------- | ------------------------ | ---------------------------------- |
| Document, live category   | 200                      | 200                                |
| RSC, live category        | 404 (rewritten)          | 200 `text/x-component`             |
| RSC, placeholder category | 200 (prerendered `.rsc`) | 200                                |
| Document, unknown slug    | 404, complete page       | 404, complete page                 |
| RSC, unknown slug         | 404 (rewritten)          | 404 from `[category]` `notFound()` |

Trade-off: an RSC request for an unknown slug now reaches `[category]`, which calls `notFound()` before any data read, so it costs a cheap function run and no BFF request. The empty-`<body>` problem the rewrite exists for concerns documents only; the client router handles a 404 RSC response itself.

## Tests

- **Unit** (`apps/web/__tests__/lib/unknownCategoryRewrite.test.ts`): the rule carries `missing` with the `rsc` header and no `value`, and the destination is unchanged. The `:slug` pattern is compiled as Next does (`next/dist/compiled/path-to-regexp`, or the inner regex wrapped in `^(?:…)$` if that module is unusable from Jest) and must match unknown slugs, match no `ECO_CATEGORIES` slug and skip percent-encoded slugs. One test asserts that `co2-emissions.rsc` **is** matched by the pattern: the header guard is load-bearing, and removing it must fail a test.
- **Existing coverage kept:** `__tests__/app/[category]/page.test.tsx` already asserts that an unknown slug calls `notFound()` with no data request; `e2e/seo.spec.ts` already asserts the complete 404 of an unknown slug without JavaScript.
- **E2E** (`e2e/category-navigation.spec.ts`, untagged): set a `window` marker on the home page, follow a link to a live category and assert the marker survives, i.e. no document reload. It guards the client-navigation contract, but passes locally before and after this fix: local servers do not route RSC as `/<slug>.rsc`.

Because no local test can reproduce the Vercel routing, the post-deploy check in `docs/deploy/vercel.md` is the real verification. Automating it in CI after the production deploy is a possible follow-up, out of scope here.

## Alternatives rejected

- **Widen the lookahead to `[/.]`:** depends on Vercel's internal suffix, and slugs such as `/co2-emissions.foo/` would lose the complete 404.
- **Prerender the live categories (`generateStaticParams`):** the build would depend on the BFF and the providers.
- **`proxy.ts`:** one more invocation on every request of the site.
- **Remove the rewrite:** unknown slugs would get the empty-`<body>` 404 again.
- **`has` on `Accept: text/html`:** browser `Accept` values vary and crawlers may send `*/*`; `rsc` is Next's own contract.

## Risks

- **Local green, production red:** covered only by the post-deploy check (develop preview before the PR to `main`, production after it).
- **The rule stops applying to documents:** covered by the unit test of the rule and by `seo.spec.ts`.
