## Why

When a provider accepts the connection and never answers, the API makes three attempts of 10 s plus the waits between them: a request measured locally took 31.5 s. The web gives up on each read after 10 s, so it never receives the stored snapshot.

## What Changes

- The load of a provider-backed section has 7 s in total. After that it counts as a provider failure: the stored snapshot is served (and reported) or, without one, the request ends as a `502`.

## Impact

- API: `ProviderSnapshotService`, unit tests, `AGENTS.md`, `ROADMAP.md`.
- Spec: `provider-snapshot-fallback`.
- No new environment variable, dependency or contract change.
