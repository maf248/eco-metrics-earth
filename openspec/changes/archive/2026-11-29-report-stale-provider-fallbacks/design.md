## Context

`ProviderSnapshotService.resolve` is the only place that turns a `ProviderError` into a stale `200`. `AllExceptionsFilter` never sees that error, and it is the only Sentry capture point today.

## Decisions

- **Report from the service, through a small collaborator.** `ProviderFallbackReporter.report(key, error, fetchedAt)` owns the throttle, the capture and the flush, so the service stays free of Sentry and its tests use a stub. It is called only once a snapshot was found: without one the error is rethrown and the filter captures it, so a failure is never captured twice.
- **One issue per snapshot key** (`['provider-fallback', key]`). The key is the category or section, so an outage of one section does not hide another one. A provider that feeds several sections opens one issue for each.
- **Level `error`.** Sentry derives the priority of an error issue from the event level: `ERROR` and `FATAL` are high, `WARNING` is medium. Only high priority triggers the email rule of the runbook. The `502` capture moves to the same level, otherwise the worse failure would be the quieter one.
- **Window of 6 hours per key**, the one already used for provider outages. Every key failing at once is 13 events per window per instance; the client-key limit of 80 events a day stays the backstop.
- **Awaited flush, bounded to 2 s**, as in the filter: Cloud Run throttles the CPU after the response. It happens only for an admitted report, so at most one response per key and window waits.
- **Never breaks a response**: a throwing capture or flush is ignored.

## Limits

- A failure is seen when the API tries to refresh the data, not at the moment it happens: the delay depends on the provider cache and on the traffic.
- Sentry emails for a new issue or for a regression of a resolved one. After an outage the issue has to be resolved, so the next one alerts again. The runbook says so.
