## MODIFIED Requirements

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

## ADDED Requirements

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
