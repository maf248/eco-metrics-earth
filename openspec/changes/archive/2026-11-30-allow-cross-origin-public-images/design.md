## Context

`harden-security-headers` (2026-09-15) applied CORP `same-origin` to every route and rejected a per-path exception, because social crawlers fetch the image server-side, where CORP is not evaluated. That holds, but it left out sites that hotlink the image with an `<img>`: there the visitor's browser enforces CORP and blocks it.

## Decisions

- **Exception by path, in `headers()`.** One rule per public image path, placed after the `/(.*)` rule. When two rules match a path and set the same header, Next.js keeps the last one, so the exceptions override CORP only and the rest of the security headers still come from the general rule.
- **Paths.** `/og-image.png`, `/:category/og-image.png`, `/icons/:path*` and `/favicon.ico`. The category is a one-segment pattern instead of a list of slugs, so a new category needs no change here.
- **Value `cross-origin`.** `same-site` would still block other sites, and CORP has no allowlist of domains.
- **No CORS change.** An `<img>` load does not need it.

## Risks

- Other sites can hotlink these images and use our bandwidth. Accepted: they are small, public and meant to be shown elsewhere.
- Not-found responses under these paths also carry `cross-origin`. Harmless: they hold nothing private.
- Vercel may resolve headers differently from a local Next.js server, so the headers are checked again in production after the deploy (`docs/deploy/vercel.md`).
- No E2E loads an image from another site: Chrome's Local Network Access blocks any external page from `localhost`, whatever the headers. It was checked by hand against a production build, with that protection off: the card and an icon load, `/geo/world-silhouette.svg` fails with `ERR_BLOCKED_BY_RESPONSE.NotSameOrigin`.

## Alternatives considered

- **Remove CORP from the whole site.** Rejected: pages and data keep the protection at no cost.
- **Exclude the paths from the general rule with a negative lookahead.** Rejected: those responses would lose every other security header or need them declared twice.
