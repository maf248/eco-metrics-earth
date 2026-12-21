## MODIFIED Requirements

### Requirement: A cold start refresh replaces the served snapshot or reports its failure

While a key's background refresh runs and its last good value is within the warm start window, `resolve` of that key SHALL return that value with `stale: false` and SHALL NOT start another load; past the window it SHALL take the usual path. A successful refresh SHALL become the last good value with `fetchedAt` now and SHALL be persisted under the write policy. Every failure SHALL be logged as a warning; only a `ProviderError` that is not an `OutboundTimeoutError` SHALL also be reported to `ProviderFallbackReporter` with the snapshot's `fetchedAt`. A refresh SHALL never cause an unhandled rejection.

#### Scenario: Requests during the refresh do not load again

- **GIVEN** a warm start served a snapshot and its refresh is still running
- **WHEN** `resolve` of the same key runs again
- **THEN** it returns the same payload with `stale: false` and `load` is not called again

#### Scenario: A hung refresh does not keep an old snapshot fresh

- **GIVEN** a warm start served a snapshot whose refresh never settles
- **WHEN** `resolve` of the same key runs after the snapshot passed the warm start window
- **THEN** `load` is called again and the usual path decides the result

#### Scenario: A successful refresh becomes the last good value

- **GIVEN** a warm start served a snapshot and its refresh resolves a new payload
- **WHEN** `resolve` of the key runs after the refresh and `load` then fails with a `ProviderError`
- **THEN** the refreshed payload is served with `stale: true` and the `fetchedAt` of the refresh, and the persist step ran for the refreshed payload

#### Scenario: A failed refresh is reported

- **GIVEN** a warm start served a snapshot and its refresh throws a `ProviderError` that is not an `OutboundTimeoutError`
- **WHEN** the refresh settles
- **THEN** the reporter receives the key, that error and the snapshot's `fetchedAt` once, and no rejection is unhandled

#### Scenario: A timed-out refresh is only logged

- **GIVEN** a warm start served a snapshot and its refresh throws an `OutboundTimeoutError`
- **WHEN** the refresh settles
- **THEN** a warning naming the key and the error is logged, the reporter is not called and no rejection is unhandled

#### Scenario: A timed-out refresh leaves the next request on the usual path

- **GIVEN** a warm start served a snapshot and its refresh threw an `OutboundTimeoutError`
- **WHEN** `resolve` of the key runs again and `load` fails with a `ProviderError`
- **THEN** `load` was called again, the snapshot is served with `stale: true`, and the reporter receives that error once

#### Scenario: A programming error in the refresh is only logged

- **GIVEN** a warm start served a snapshot and its refresh throws a plain `Error`
- **WHEN** the refresh settles
- **THEN** a warning is logged, the reporter is not called and no rejection is unhandled
