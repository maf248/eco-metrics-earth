## MODIFIED Requirements

### Requirement: Known noise is not sent

The client options SHALL ignore the two `ResizeObserver` loop messages and `Transition was aborted because of invalid state` (a View Transition the browser aborts when the document is hidden) and SHALL deny URLs that start with `chrome-extension://`, `moz-extension://` or `safari-extension://`.

#### Scenario: Noise lists are configured

- **WHEN** the options helper runs with a DSN
- **THEN** `ignoreErrors` contains both `ResizeObserver` messages and the aborted transition message and `denyUrls` matches the three extension schemes

## ADDED Requirements

### Requirement: A section without data is reported per section with its cause

`reportSectionFailure(section, error)` SHALL capture at level `error` with fingerprint `['section-data-missing', <section>]` and the tags `section` and `cause`, keeping its once-per-6-hours throttle per section. `cause` SHALL come from the first match in the error's `cause` chain: `api-timeout` for a `DOMException` named `TimeoutError` or `AbortError`, `api-status-<status>` for a `BffStatusError`, `api-unexpected-payload` for a `BffShapeError`, `api-unreachable` for a `TypeError` with the message `fetch failed` (what `fetch` throws when the API cannot be reached), else `unknown`. `bffFetch` SHALL throw `BffStatusError` (with `status`, message `BFF responded with HTTP <status>`) for a non-OK answer that is not the provider `502`.

#### Scenario: An API that did not answer in time

- **GIVEN** a section read failed with an error whose cause is a `TimeoutError` `DOMException`
- **WHEN** `reportSectionFailure('exposure', error)` runs
- **THEN** `captureException` is called once with fingerprint `['section-data-missing', 'exposure']`, level `error` and the tags `section: 'exposure'` and `cause: 'api-timeout'`

#### Scenario: An API that answered 500

- **GIVEN** a section read failed with an error whose cause is `BffStatusError(500)`
- **WHEN** it is reported
- **THEN** the `cause` tag is `api-status-500`

#### Scenario: Unknown causes are still reported

- **GIVEN** an error with no recognised cause
- **WHEN** it is reported
- **THEN** it is captured with the `cause` tag `unknown`

#### Scenario: The throttle is unchanged

- **GIVEN** a failure of a section was reported at time T
- **WHEN** the same section fails at T + 1 hour and at T + 6 hours
- **THEN** only the second is captured
