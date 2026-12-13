## Signals

| Signal                 | Where                           | Level                | Fingerprint                                | Means                                                                   |
| ---------------------- | ------------------------------- | -------------------- | ------------------------------------------ | ----------------------------------------------------------------------- |
| `provider-unavailable` | API, `AllExceptionsFilter`      | `error` (email)      | `['provider-unavailable', <snapshot key>]` | A section got a `502`: its provider failed and nothing was stored       |
| `section-data-missing` | Web, `reportSectionFailure`     | `error` (email)      | `['section-data-missing', <section>]`      | A section rendered without data because the API did not answer usefully |
| `provider-fallback`    | API, `ProviderFallbackReporter` | `warning` (no email) | `['provider-fallback', <snapshot key>]`    | The provider load failed; the last good data was served                 |
| Request attempt lines  | API, Cloud Logging              | `WARNING` / `INFO`   | n/a                                        | One failed, recovered or slow provider request                          |

Sentry derives the issue priority from the level: `error` is high (the existing alert rule emails it) and `warning` is medium (no email, visible under Warnings). Throttles are unchanged: 6 h per provider group per instance, 5 min for any other group.

## API

### 1. Errors

`common/errors/` gains two `ProviderError` subclasses:

- `ProviderLoadTimeoutError(limitMs)`: replaces the plain `ProviderError` of the 7 s limit, message unchanged (`Provider load timed out after 7000 ms`), so it can be told apart from a provider's own failure.
- `ProviderUnavailableError(snapshotKey, cause)`: thrown by `resolve` instead of the original error when nothing can be served. Message `No data to serve for "<key>": <cause name>: <cause message>`, `cause` the original error, public `snapshotKey`. It is still a `ProviderError`, so the filter answers the same constant `502`.

### 2. `ProviderSnapshotService.resolve`

- A load that fails within the limit and is covered by a snapshot: reported at once (as today).
- A load that passes the limit and is covered by a snapshot: not reported yet. The pending load gets a handler: a later `ProviderError` rejection is reported then (with the snapshot's `fetchedAt`); a later success or a non-provider error is logged only (`INFO` / `WARNING`). Without this, every slow-but-healthy load of a cold start would be a Sentry event.
- Nothing to serve: throw `ProviderUnavailableError(key, error)`. A late outcome of that load is not reported: the `502` already was.

### 3. `ProviderFallbackReporter`

Level `warning`. Fingerprint, tag, extra, throttle and flush unchanged.

### 4. `AllExceptionsFilter`

For a `ProviderError`, the event group and fingerprint use the snapshot key when the error is a `ProviderUnavailableError`: group `provider-unavailable:<key>`, fingerprint `['provider-unavailable', <key>]`, tag `snapshotKey`. A `ProviderError` without a key (none is expected today) keeps `['provider-unavailable']`. Level stays `error`. The log entry, `causes` chain and response body are unchanged.

### 5. Outbound attempt logs

`OutboundHttpClient.execute` times every attempt and logs through the Nest `Logger` (pino JSON):

- a failed attempt (`OutboundHttpError`): `WARNING`, message `Provider request attempt <n>/<max> failed (<reason>): <host><path>`, fields `host`, `path`, `attempt`, `maxAttempts`, `reason` (`HTTP <status>`, `timeout`, `network error`), `willRetry`, `durationMs`;
- a success after a failed attempt: `INFO`, `Provider request recovered on attempt <n>/<max>: <host><path>`;
- a success slower than `OUTBOUND_SLOW_REQUEST_MS` (3,000 ms): `WARNING`, `Slow provider request (<n> ms): <host><path>`, field `durationMs`.

The query string is left out (it holds no secret, but it makes the lines long and unique). Errors that are not `OutboundHttpError` (an oversized or unparseable body) are not attempt failures and keep propagating unlogged here; the snapshot service or the filter logs them. No stack, header or body is logged.

## Web

### 6. Typed status error

`fetchEnvelope` throws `BffStatusError(status)` (message unchanged, `BFF responded with HTTP <status>`) instead of a plain `Error`, so the cause can be read without parsing a message.

### 7. `reportSectionFailure`

`captureException(error, { level: 'error', fingerprint: ['section-data-missing', section], tags: { section, cause } })`. `cause` comes from the first match in the error's `cause` chain:

| Cause                    | Match                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| `api-timeout`            | `DOMException` named `TimeoutError` or `AbortError`                                                      |
| `api-status-<n>`         | `BffStatusError`                                                                                         |
| `api-unexpected-payload` | `BffShapeError`                                                                                          |
| `api-unreachable`        | `TypeError` with the message `fetch failed` (undici); any other `TypeError` is a bug and stays `unknown` |
| `unknown`                | anything else                                                                                            |

The 6 h throttle per section is unchanged.

### 8. Noise

`ignoreErrors` adds `Transition was aborted because of invalid state`: a View Transition the browser aborts because the document was hidden (tab switch during a navigation). It says nothing about the app.

### 9. Chart resize guard

The `ResizeObserver` callback of `EChart` resizes only when the instance is not disposed and the observed content box is wider and taller than 0. While Next hides the previous route during a client navigation, its chart containers measure 0 × 0; resizing then makes ECharts recompute layouts (a map's geometry) with no space and throw. When the container becomes visible again the observer fires with its real size and the chart resizes as usual.

## Alternatives considered

- **Report web sections that got a provider `502`.** Rejected: the API already reports it per key; doubling it spends quota and splits one problem across two projects.
- **Keep one `provider-unavailable` group and add tags.** Rejected: the throttle is per group, so a second section without data in 6 h would still be silent.
- **Sentry structured logs for request attempts.** Rejected: Cloud Logging is already where request-level detail lives, free up to 50 GiB a month, and correlated by `requestId`.
- **Catch errors around `chart.resize()`.** Rejected: it would hide real chart bugs; skipping a resize with no space to lay out is the documented way to handle hidden containers.

## Risks

- **A late failure is reported outside a request.** Cloud Run throttles the CPU after the response, so the event may leave only when the next request arrives. Accepted: the warning is informational.
- **Issue history.** Existing `provider-unavailable` and section issues will not merge with the new fingerprints; old ones are resolved by hand once.
