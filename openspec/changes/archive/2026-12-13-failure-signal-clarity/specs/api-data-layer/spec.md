## ADDED Requirements

### Requirement: Provider request attempts are logged

`OutboundHttpClient` SHALL time every attempt and log, through the Nest `Logger`, without stack, header, body or query string:

- each attempt that fails with an `OutboundHttpError`: one `WARNING` entry with the message `Provider request attempt <n>/<max> failed (<reason>): <host><path>` and the fields `host`, `path`, `attempt`, `maxAttempts`, `reason` (`HTTP <status>`, `timeout` or `network error`), `willRetry` and `durationMs`;
- a success after at least one failed attempt: one `INFO` entry `Provider request recovered on attempt <n>/<max>: <host><path>`;
- a success slower than `OUTBOUND_SLOW_REQUEST_MS` (3,000 ms): one `WARNING` entry `Slow provider request (<ms> ms): <host><path>` with `durationMs`.

Other errors (an oversized or unparseable body) SHALL propagate as before without an attempt entry.

#### Scenario: A retried failure is logged per attempt

- **GIVEN** a transport that answers `503` once and then `200`
- **WHEN** `getText` runs
- **THEN** one `WARNING` entry has `attempt: 1`, `reason: 'HTTP 503'` and `willRetry: true`, one `INFO` entry says the request recovered on attempt 2, and the body is returned

#### Scenario: A final failure says it gives up

- **GIVEN** a transport that times out on every attempt
- **WHEN** `getText` runs
- **THEN** three `WARNING` entries are written with `reason: 'timeout'`, the last with `willRetry: false`, and the `OutboundTimeoutError` is thrown

#### Scenario: A slow success is logged

- **GIVEN** a transport that answers `200` after more than 3,000 ms
- **WHEN** `getText` runs
- **THEN** one `WARNING` entry with `durationMs` above 3,000 is written and the body is returned

#### Scenario: A fast success logs nothing

- **GIVEN** a transport that answers `200` at once
- **WHEN** `getText` runs
- **THEN** no attempt entry is written
