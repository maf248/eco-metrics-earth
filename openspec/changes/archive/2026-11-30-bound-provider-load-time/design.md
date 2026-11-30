## Decisions

- **One limit in `resolve`**, not in the HTTP client: a section can make several requests (ten for GBIF) and what has to be bounded is their sum. Every provider-backed endpoint goes through `resolve`.
- **7 s**: the web waits 10 s, and the snapshot read and the bounded Sentry flush (2 s) come after the limit. The 13 endpoints measured with a cold cache took at most 2.4 s.
- **A `ProviderError`**, so the existing fallback, warning, report and `502` apply unchanged.
- **The load is not aborted.** If it ends later, its result still fills the provider client's cache and the next request is fresh; a late rejection is ignored.

## Limits

- A bucket that hangs at the same time can add up to 5 s, and then the web may still give up.
