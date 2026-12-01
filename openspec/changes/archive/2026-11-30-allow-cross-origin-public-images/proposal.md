## Why

The web app sends `Cross-Origin-Resource-Policy: same-origin` on every response, so browsers refuse to show its images inside pages of other sites. Link-preview validators (linkpreview.app, spl.ing) show a broken social card, and so would any forum, blog or feed reader that links the image directly. Server-side scrapers (WhatsApp, Slack, X) are not affected.

## What Changes

- The social cards (`/og-image.png` and `/<category>/og-image.png`), `/icons/*` and `/favicon.ico` send `Cross-Origin-Resource-Policy: cross-origin`.
- Every other response keeps `same-origin`, and the other security headers do not change anywhere.

## Impact

- Web: `apps/web/next.config.ts`, `apps/web/e2e/security-headers.spec.ts`.
- Docs: `apps/web/README.md`, `docs/deploy/vercel.md`.
- Spec: `web-security-headers`.
- No new environment variable, dependency or API change.
