# Sentry error tracking (web and API)

Sentry (EU data region, Developer plan: 1 user, 5k errors per month, email alerts, 1 uptime monitor) reports unexpected errors of the web (`eco-metrics-web`) and the API (`eco-metrics-api`). Constants: organization `eco-metrics-earth`, host `https://de.sentry.io`.

The click paths below are those of the Sentry UI at the time of writing. If a label moved, match it by name.

## Why Sentry and Error Reporting

- **Cloud Logging and Error Reporting** keep recording every API 5xx (see section 23 of [`cloud-run.md`](./cloud-run.md)). They are unchanged.
- **Sentry** is an additional view: web server and browser errors (which only reached Vercel logs or nobody), release and environment tagging, alerts and an uptime check.
- Only errors are sent: no tracing, profiling or Session Replay, and no user context set by the app (`sendDefaultPii: false`, so no default PII such as cookies or request bodies). An error event carries its stack trace, the page URL, breadcrumbs of recent navigation, fetch calls, console output and clicks, and browser and OS context. The SDK's default integrations stay on, apart from `BrowserSession`. Sentry still infers the client IP server-side unless the organization setting below is on.

## What is sent and what is not

- Sent: API 5xx (one capture per event group per window, see below), provider failures (a `provider-fallback` or `provider-unavailable` issue per snapshot key; see [Provider alerts](#3-provider-alerts)), web sections rendered without data (`section-data-missing`, one issue per section), web server render errors (through Next's `onRequestError`) and client render errors (`error.tsx`, `global-error.tsx`).
- Never sent: any 4xx, handled `provider-unavailable` pages on the web (they do not throw), errors whose Next `digest` shows the server already reported them, `ResizeObserver` noise, View Transitions aborted in a hidden tab, and browser-extension scripts. Each provider request attempt that fails, recovers or is slow goes only to Cloud Logging (`OutboundHttpClient`).
- `AllExceptionsFilter` is the only API capture point of 5xx, and `ProviderFallbackReporter` the only one of a provider failure hidden by a snapshot (a `200`). Both throttle in memory: each `provider-unavailable` and `provider-fallback` key once per 6 hours per instance, any other `name: message` once per 5 minutes.

## Variables and secrets

| Name                                                 | Where                                   | Kind     | Used by                                          |
| ---------------------------------------------------- | --------------------------------------- | -------- | ------------------------------------------------ |
| `NEXT_PUBLIC_SENTRY_DSN`                             | Vercel env, Production and Preview      | variable | web build (inlined), CSP, browser and server SDK |
| `SENTRY_DSN_API`                                     | GitHub repository variable              | variable | `deploy-api.yml`, becomes Cloud Run `SENTRY_DSN` |
| `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE` | Cloud Run env, set by the deploy        | env      | `apps/api`                                       |
| `SENTRY_AUTH_TOKEN`                                  | Vercel env, Production and Preview only | secret   | web source map upload only (the API needs none)  |

DSNs are public by design but they are **variables, not constants in the repo**: the repository is public, and a committed DSN would let forks and local runs send events into the 5k quota. An unset DSN means Sentry is disabled. The organization slug, project slugs and `https://de.sentry.io` are not secrets and live in `apps/web/next.config.ts` and `deploy-api.yml`.

**The token is never pasted into chat, a file or a commit.** No GitHub secret is needed.

## 1. Create the auth token and store the variables

1. In Sentry open **Settings → Developer Settings → Organization Tokens → Create New Token**, name it `eco-metrics-ci` and copy the `sntrys_...` value once (Sentry shows it only at creation). An Organization Auth Token gets the CI scopes (release creation and source map upload) automatically. If the UI offers a personal token instead, it needs only `project:releases` and `org:read`.
2. Vercel: project **Settings → Environment Variables**, add `SENTRY_AUTH_TOKEN` for **Production** and **Preview**, type **Secret**, leave Development unchecked (Vercel stores one row per environment).
3. Vercel: add `NEXT_PUBLIC_SENTRY_DSN` with the `eco-metrics-web` DSN for **Production** and **Preview** (type **Config**, not Secret: it is public and is inlined in the browser bundle). Leave Development unchecked.
4. GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**, name `SENTRY_DSN_API`, value the `eco-metrics-api` DSN. One value serves both Cloud Run services.
5. Do this before merging to `develop`. Vercel applies variables only to **new builds**, so redeploy the web after adding or changing `NEXT_PUBLIC_SENTRY_DSN` (a change under the Vercel ignore pattern does not trigger a build by itself). The API needs a new deploy to pick up `SENTRY_DSN_API`.

The deploy sets `SENTRY_ENVIRONMENT` to the deploy target (`production` for `eco-metrics-api`, `development` for `eco-metrics-api-dev`, both in the `eco-metrics-api` project) and `SENTRY_RELEASE` to the commit SHA. The web uses `production` or `preview` from `VERCEL_ENV` and the commit SHA as release.

## 2. Alert rules

Per project, under **Monitors → Alerts**. All email the owner (the only member).

| Rule                                                            | Project           | Trigger                                           | Environment  | Throttle   |
| --------------------------------------------------------------- | ----------------- | ------------------------------------------------- | ------------ | ---------- |
| `Send a notification for high priority issues` (Sentry default) | each              | Sentry marks a new issue as high priority         | `production` | none       |
| `Escalation or regression (web)`                                | `eco-metrics-web` | An issue escalates, or a resolved issue regresses | `production` | 30 minutes |
| `Escalation or regression (api)`                                | `eco-metrics-api` | An issue escalates, or a resolved issue regresses | `production` | 30 minutes |

"Escalates" is Sentry's own spike detection, so no fixed event-count rule is needed. An environment only appears in the filter after the project receives its first event in it.

## 3. Provider alerts

| Issue                                   | Level     | When                                                                                                                                                           | What the page shows                                      |
| --------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `provider-unavailable`, one per key     | `error`   | A provider failed and there was no snapshot (`502`)                                                                                                            | The unavailable state                                    |
| `section-data-missing`, one per section | `error`   | The web got no usable answer from the API for a section (tag `cause`: `api-timeout`, `api-status-<n>`, `api-unexpected-payload`, `api-unreachable`, `unknown`) | The section without data, or the last good page          |
| `provider-fallback`, one per key        | `warning` | A provider failed or sent unusable data and a stored snapshot was served                                                                                       | The last good data, with a stale notice as it gets older |

The tag `snapshotKey` names the category or section. Sentry derives the priority from the level (`error` is high, `warning` is medium) and only a new high priority issue triggers the email rule above: a section without data emails, a failure covered by a snapshot is only listed. A load that passes the 7 s limit and is covered by a snapshot is reported only if it then fails; one that finishes late is only logged. A cold start's background refresh that times out is only logged too: it runs after the response, when Cloud Run throttles the CPU, so its timers fire late whatever the provider does. The next request of that category in the same instance asks the provider again and reports a real failure; at worst, a provider that keeps hanging is reported once its snapshot is older than 7 days.

Earlier versions grouped every `502` in one `provider-unavailable` issue and reported `provider-fallback` at level `error`; resolve those old issues once, since the new fingerprints and levels open new ones.

The failure is detected when the API tries to refresh the data, so it can lag by as long as the provider cache lasts (by default up to a week, for NOAA LSA). A provider that feeds several sections opens one issue for each.

When one arrives, read the error of the event (a status, a timeout or unusable data) and call `GET /api/v1/health/dependencies` of the API with the `X-Internal-Api-Key` header to see whether the provider answers now. If it does, the failure was temporary, or one of its files is missing or changed format. After it recovers, **resolve the issue**: an open one emails again only if Sentry sees it escalate, while a resolved one emails as soon as it regresses.

Both API services report to `eco-metrics-api`: development failures show up there too, but its rules only email for `production`.

## 4. Privacy: do not store IP addresses

In **Settings → Security & Privacy** (organization level) turn on **Prevent Storing of IP Addresses**. Without it Sentry records the browser IP from the ingest request, even with `sendDefaultPii: false`. It applies to every project.

## 5. Quota guards

- **Client-key rate limit** (the daily backstop): **Settings → Projects → project → Client Keys (DSN) → Configure → Rate limit**, set to **80 events per 1 day** in both projects. Even a flood the app-side throttle does not collapse cannot burn the monthly quota.
- **Inbound filters** and **spike protection**: leave on (**Settings → Projects → project → Inbound Filters**; spike protection is on by default).
- **Quota check**: **Stats** in the organization menu shows the monthly usage.

## 6. Uptime monitor

The Developer plan allows one monitor: **Monitors → Uptime → Add Uptime Monitor**, project `eco-metrics-web`, environment `production`, URL `https://eco-metrics.earth/`, `GET`, every 1 minute, timeout 10 s, default assertions (status 200 to 299), assigned to the owner. An issue opens after 3 failed checks and resolves after 1 success.

Why the web: a fully down site produces no errors, so only an uptime check can see it. An API outage already surfaces as web server errors (BFF reads that throw) and as API 5xx events, and the API liveness endpoint is free of provider calls so it would add little signal.

## 7. Stack traces

- **Web**: with `SENTRY_AUTH_TOKEN` set, the Vercel build uploads source maps for the release and deletes them from `.next`, so they are never served. Without a token the plugin is disabled and the build still succeeds.
- **API**: the image starts Node with `--enable-source-maps` (Dockerfile `CMD`), so `Error.stack` shows TypeScript paths from the `main.js.map` shipped in the image. This applies to Sentry and also to the stack in the Cloud Logging entry that Error Reporting groups on. There is no upload and the API needs no token.

## 8. Verify end to end

- **Web**: on the production page, open the browser console and run `setTimeout(() => { throw new Error('sentry-verify') })`. The error appears in `eco-metrics-web` with environment `production` (an ad blocker may block the client request). Its stack shows `<anonymous>` because the code came from the console; errors from the app's own code show mapped source files. Resolve the test issue afterwards.
- **API**: force a provider failure on the dev service; it appears once as `provider-fallback` (with a stored snapshot) or `provider-unavailable` (without one) in `eco-metrics-api` with environment `development`, and the stack shows `.ts` paths (also in Cloud Logging).
- `/api/v1/health` must still answer `ok` with Sentry enabled.

## Roll back

Unset the variable (`NEXT_PUBLIC_SENTRY_DSN` in Vercel, `SENTRY_DSN_API` in GitHub) and redeploy. Without a DSN the SDK is not initialized and no network call is made.
