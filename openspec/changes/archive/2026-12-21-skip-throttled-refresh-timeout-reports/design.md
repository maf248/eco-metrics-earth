## Technical approach

In `ProviderSnapshotService.refresh`, the rejection handler keeps its warning log and reports to `ProviderFallbackReporter` only a `ProviderError` that is not an `OutboundTimeoutError`:

| Refresh failure                                                                                         | Log     | Sentry report |
| ------------------------------------------------------------------------------------------------------- | ------- | ------------- |
| `OutboundTimeoutError`                                                                                  | warning | no            |
| any other `ProviderError` (`OutboundHttpStatusError`, `OutboundNetworkError`, `ProviderDataError`, ...) | warning | yes           |
| any other error                                                                                         | warning | no            |

The provider clients rethrow `OutboundTimeoutError` unchanged (they only wrap `SyntaxError` or their own client errors), so the class of the rejection identifies a timeout.

### Why a timeout of the refresh says nothing about the provider

The refresh starts after the response of the warm start is sent. Cloud Run throttles the CPU of an instance with no request in flight, so its timers and sockets barely run until the next request. The per-attempt timeout (`AbortSignal.timeout`) measures wall-clock time, so it fires once the CPU comes back, whatever the provider did. The logs show it: attempts to unrelated hosts all "time out" together, up to 9 s after their 10 s limit.

### Why real outages are still reported

Once the refresh settles, the key is warm-started and has no refresh in flight, so its next request runs the usual path: `load()` with the 7 s limit, while the request keeps the CPU. A provider that is really down or hanging fails there, and a snapshot covering it is reported exactly as today (`ProviderFallbackReporter`, or the report after the 7 s limit). While the refresh is still hanging, requests get the warm-started snapshot without loading, as today. A snapshot that passes the 7-day window is never warm-started fresh, so a long outage cannot stay hidden behind it.

The refresh's own timeout keeps its warning log in Cloud Logging (`Background refresh of "<key>" failed: OutboundTimeoutError: ...`), next to the per-attempt lines of `OutboundHttpClient`.

## Alternatives considered

- **Keep the CPU allocated (`--no-cpu-throttling`) or keep an instance warm.** Rejected: both cost money.
- **Wait for the refresh inside the warm-start request.** Rejected: it brings back the provider wait the warm start removed from cold starts.
- **Detect starvation by comparing an attempt's duration with its timeout.** Rejected: a heuristic on timer lateness is fragile and needs the duration to travel through the error.
- **Skip every refresh failure.** Rejected: an HTTP status, a network error or unusable data comes from the provider, not from the CPU, and stays a useful early signal.

## Risks

- **A provider that times out for real is reported one request later.** It is reported by the usual path of the key's next request in the instance. On an instance that gets a single request per key and scales to zero, the report waits for a later instance, at worst until the snapshot leaves the 7-day window. Accepted: the user already gets the snapshot, which is what a `provider-fallback` warning would say, and the web shows its own stale notice after 7 days.
- **A starved refresh can still fail as a network error** and be reported. Not seen in the logs; if it appears, it is a separate change.
