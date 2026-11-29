## ADDED Requirements

### Requirement: A snapshot served for a failed provider is reported

When `resolve` serves a snapshot because `load()` threw a `ProviderError`, it SHALL report the key, the error and the snapshot's `fetchedAt` to `ProviderFallbackReporter` before returning, and SHALL keep logging its warning. It SHALL NOT report a successful load, an error it rethrows, or an error that is not a `ProviderError`.

#### Scenario: Stale result is reported

- **GIVEN** `load` throws a `ProviderError` and the store holds a snapshot
- **WHEN** `resolve` runs
- **THEN** the reporter receives the key, that error and the stored `fetchedAt` once, and the stale result is returned

#### Scenario: Nothing stored is not reported here

- **GIVEN** `load` throws a `ProviderError` and the store has no snapshot
- **WHEN** `resolve` runs
- **THEN** the error is rethrown and the reporter is not called, because the exception filter captures it

#### Scenario: Success and programming errors are not reported

- **WHEN** `load` succeeds, or throws a plain `Error`
- **THEN** the reporter is not called
