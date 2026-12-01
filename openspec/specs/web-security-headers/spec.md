# web-security-headers Specification

## Purpose

Defines the HTTP security headers and content security policy served by the Next.js web app.

## Requirements

### Requirement: Web app serves HTTP security headers on all routes

The Next.js web app SHALL serve a set of HTTP security headers on every response via the `headers()` function in `next.config.ts`. These headers MUST be applied to all routes matching `'/(.*)'`. The only exception is the value of `Cross-Origin-Resource-Policy` on the public images, defined in its own requirement.

#### Scenario: Any page response includes X-Frame-Options

- **WHEN** a browser requests any page of the web app
- **THEN** the response includes `X-Frame-Options: DENY`

#### Scenario: Any page response includes X-Content-Type-Options

- **WHEN** a browser requests any page of the web app
- **THEN** the response includes `X-Content-Type-Options: nosniff`

#### Scenario: Any page response includes Referrer-Policy

- **WHEN** a browser requests any page of the web app
- **THEN** the response includes `Referrer-Policy: strict-origin-when-cross-origin`

#### Scenario: Any page response includes an extended Permissions-Policy

- **WHEN** a browser requests any page of the web app
- **THEN** the response includes `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), midi=()`

#### Scenario: Any page response includes Cross-Origin-Opener-Policy

- **WHEN** a browser requests any page of the web app
- **THEN** the response includes `Cross-Origin-Opener-Policy: same-origin`

#### Scenario: Any page response includes Cross-Origin-Resource-Policy

- **WHEN** a browser requests any page of the web app
- **THEN** the response includes `Cross-Origin-Resource-Policy: same-origin`

### Requirement: Web app serves a Content-Security-Policy header

The web app SHALL serve a `Content-Security-Policy` with: `default-src 'self'`; `script-src 'self' 'unsafe-inline'` (plus `'unsafe-eval'` in development only); `style-src 'self' 'unsafe-inline'`; `font-src 'self'`; `img-src 'self' data: blob:`; `connect-src 'self'`, plus the Sentry ingest origin only when a Sentry DSN is configured; `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`; `object-src 'none'`; `frame-src 'none'`; and `upgrade-insecure-requests` in production only.

#### Scenario: CSP prevents embedding in iframes

- **WHEN** a third-party site attempts to embed the web app in an `<iframe>`
- **THEN** the browser blocks the embed due to `frame-ancestors 'none'` in the CSP

#### Scenario: CSP allows self-hosted scripts and Next.js inline scripts

- **WHEN** the browser loads a page with Next.js hydration scripts
- **THEN** inline scripts are permitted via `script-src 'self' 'unsafe-inline'`

#### Scenario: CSP allows Google Fonts stylesheets and font files

- **WHEN** the browser loads any page of the web app
- **THEN** the `Content-Security-Policy` header contains `style-src 'self' 'unsafe-inline'` and `font-src 'self'`
- **AND** the header does not reference `fonts.googleapis.com` or `fonts.gstatic.com`, so Google Fonts stylesheets and font files are no longer permitted (the site self-hosts every asset it loads)

#### Scenario: CSP blocks resources from unknown origins

- **WHEN** a script or style attempts to load from an unallowed external origin
- **THEN** the browser blocks the resource and reports a CSP violation in the console

#### Scenario: CSP restricts the base URI

- **WHEN** an attacker-injected `<base href="https://evil.example">` tag is present in the page
- **THEN** the browser ignores the rewrite of relative URLs because `base-uri 'self'` only permits the document's own origin as the base URI

#### Scenario: CSP restricts form submission targets

- **WHEN** a form on the page attempts to submit to an external origin
- **THEN** the browser blocks the submission because `form-action 'self'` only permits same-origin form targets

#### Scenario: CSP blocks plugin/object embeds

- **WHEN** the page attempts to load content via `<object>`, `<embed>`, or `<applet>`
- **THEN** the browser blocks the load because `object-src 'none'` denies all such content

#### Scenario: CSP blocks nested browsing contexts

- **WHEN** the page attempts to embed an `<iframe>` or `<frame>` pointing to any origin
- **THEN** the browser blocks the nested frame because `frame-src 'none'` denies all nested browsing contexts

#### Scenario: CSP upgrades insecure subresource requests in production

- **WHEN** a production response is served and the page references a subresource via an `http://` URL
- **THEN** the browser rewrites the request to `https://` before sending it, because `upgrade-insecure-requests` is present in the production CSP

#### Scenario: CSP omits the upgrade directive in development

- **WHEN** the web app is served by the development server over `http://localhost`
- **THEN** the `Content-Security-Policy` header does NOT contain `upgrade-insecure-requests`, so local `http://` requests are never upgraded

#### Scenario: CSP allows only the Sentry ingest origin when a DSN is configured

- **GIVEN** `NEXT_PUBLIC_SENTRY_DSN` has the host `o1.ingest.de.sentry.io`
- **WHEN** the CSP is built
- **THEN** `connect-src` is `'self' https://o1.ingest.de.sentry.io`, with no wildcard and no other origin

#### Scenario: CSP keeps connect-src self without a DSN

- **GIVEN** `NEXT_PUBLIC_SENTRY_DSN` is unset, empty or not a valid URL
- **WHEN** the CSP is built
- **THEN** `connect-src` is exactly `'self'`

### Requirement: Empty .env files are removed from git tracking

The repository SHALL NOT track `apps/api/.env` or `apps/web/.env.local` in git. These files MUST be removed from the git index while being preserved locally. The `.gitignore` MUST cover these patterns.

#### Scenario: .env files are not tracked after change

- **WHEN** `git status` is run after the change
- **THEN** `apps/api/.env` and `apps/web/.env.local` do not appear as tracked files

#### Scenario: .gitignore covers .env patterns

- **WHEN** a developer creates a non-empty `apps/api/.env`
- **THEN** `git status` shows it as untracked (ignored), not as a new file to stage

### Requirement: Web analytics adds no origin to the Content-Security-Policy

Enabling Vercel Web Analytics and Speed Insights SHALL NOT change the `Content-Security-Policy`. Both products load their script and send their beacons from the site's own origin on Vercel (root-relative paths), which `script-src 'self'` and `connect-src 'self'` already permit. The policy builder SHALL NOT gain any origin for them, in particular not `va.vercel-scripts.com`, `vitals.vercel-insights.com` or `cdn.vercel-insights.com`.

#### Scenario: Production policy is unchanged

- **WHEN** the CSP is built for production without a Sentry DSN
- **THEN** the result is exactly the policy that was served before analytics was added
- **AND** `connect-src` is exactly `'self'`

#### Scenario: No Vercel analytics host is allowed

- **WHEN** the CSP is built in production and in development, with and without a Sentry DSN
- **THEN** the result contains none of `vercel-scripts.com`, `vercel-insights.com` or `vercel.com`

#### Scenario: Analytics scripts load same-origin in production mode

- **GIVEN** the installed `@vercel/analytics` and `@vercel/speed-insights` packages
- **WHEN** their production-mode script and beacon URLs are inspected
- **THEN** every one is a root-relative path on the site's own origin, and `va.vercel-scripts.com` appears only in debug-mode or `dsn` code paths

### Requirement: The web app does not announce its framework

Responses of the web app SHALL NOT carry an `X-Powered-By` header.

#### Scenario: No X-Powered-By

- **WHEN** `/` is requested
- **THEN** the response has no `X-Powered-By` header

### Requirement: Public images can be embedded by other sites

The web app SHALL serve `/og-image.png`, `/<category>/og-image.png`, `/icons/*` and `/favicon.ico` with `Cross-Origin-Resource-Policy: cross-origin`, so a browser can show them inside a page of another site. Their other security headers MUST be the same as on any other response, and every other path MUST keep `Cross-Origin-Resource-Policy: same-origin`. A not-found response under these paths MAY carry `cross-origin` too.

#### Scenario: Another site embeds a public image

- **WHEN** a page of another site loads a social card, an icon or the favicon with an `<img>`
- **THEN** the response includes `Cross-Origin-Resource-Policy: cross-origin`
- **AND** the browser shows the image

#### Scenario: Public images keep the other security headers

- **WHEN** a browser requests a social card, an icon or the favicon
- **THEN** the response includes the same `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` and `Cross-Origin-Opener-Policy` headers as a page

#### Scenario: Other static files stay same-origin

- **WHEN** a browser requests a static file outside those paths, such as `/geo/world-silhouette.svg`
- **THEN** the response includes `Cross-Origin-Resource-Policy: same-origin`
