## Technical approach

### 1. Warm start in `ProviderSnapshotService.resolve`

The first call of `resolve(key, load)` in a process runs a warm start before the usual path. It is single-flight: concurrent first calls of the same key share one warm start, and a key is warm-started at most once per process, whatever the outcome.

Warm start:

1. Read the store once (`guard('read', ...)`, bounded by `SNAPSHOT_STORE_TIMEOUT_MS`).
2. Read failed or timed out: remember it for `SNAPSHOT_FAILED_READ_RETRY_MS`, as the failure path already does, and continue with the usual path.
3. Nothing stored: remember it for `SNAPSHOT_EMPTY_READ_TTL_MS` and continue with the usual path. A provider failure then rethrows without reading again.
4. A snapshot exists: keep it as the in-memory last good value. The write policy is not touched: the first success of the key still makes its one `stat`.
   - If its age is at most `SNAPSHOT_WARM_START_MAX_AGE_MS` (7 days), return `{ payload, fetchedAt, stale: false }` and start a background refresh.
   - Otherwise continue with the usual path, which still has the snapshot in memory for a provider failure.

The age uses the same rules as the web (`providerFreshness.ts`): a `fetchedAt` in the future counts as age 0, an unparseable one is never recent.

**Why 7 days and `stale: false`.** The web shows a stale snapshot (`stale: true`) with no notice up to 7 days (`silentDays`) and a fresh one (`stale: false`) with no notice at all. Capping the warm window at 7 days means a warm-started payload never hides a notice that the stale path would show. `stale: true` keeps its meaning, "the provider failed": at a warm start the provider has not failed, it has not been asked yet.

### 2. Background refresh

`refresh(key, load)` starts `load()` without awaiting it and records the promise in a per-key map while it runs:

- success: becomes the in-memory last good value with `fetchedAt` now, and goes through `persist` (write policy unchanged);
- a `ProviderError`: one warning log and `ProviderFallbackReporter.report(key, error, snapshot.fetchedAt)`, because the payload already served came from the snapshot;
- any other error: one warning log (`Name: message`), no report. A programming error surfaces as a `500` on the next request, which runs `load()` again.

The refresh has no extra time limit: `load()` is bounded by the outbound per-attempt timeout and retries.

While a refresh of the key is running, `resolve` returns the in-memory last good value with `stale: false` and does not start another load. Without this, a second request during the refresh (the web retries a read after 10 s) would start a second load and could hit the 7 s limit while the first one is still filling the provider cache.

### 3. Usual path

Unchanged once a key is warm-started: `load()` with the 7 s limit, fresh result on success, snapshot on a `ProviderError`, rethrow otherwise.

### 4. Process warnings carry their stack

The `Dockerfile` `CMD` becomes `node --enable-source-maps --trace-warnings main.js`. Node then prints the stack of every process warning (`MaxListenersExceededWarning`, deprecations) to stderr, which Cloud Run stores as a log entry. It changes nothing else and costs nothing. Fixing the warning itself is left to the change that reads that stack.

### 5. Boot log

`main.ts` logs one `INFO` entry after `app.listen`: `API ready in <n> ms`, with the field `processUptimeMs` (`Math.round(process.uptime() * 1000)`). It measures module loading, Sentry init and Nest bootstrap together, from the process start, in the environment that matters.

## Cost

- GCS Class B: one read per key and process, next to the existing `stat`. With 20 keys and about 7 cold starts a day, both together are about 8,400 operations a month, against 50,000 free. Seeding the write policy from the read would save the `stat`, but it would rewrite the write policy requirement for about 4,200 free operations a month.
- Download size: snapshots are the payloads already served (a few KB to a few hundred KB each). Same-region egress is free.
- Logs: one line per process plus one per refresh failure.

## Alternatives considered

- **Lower the 7 s limit or the per-attempt timeout.** Rejected: there is no latency data per provider from Cloud Run, and a per-attempt timeout below a provider's normal latency would abort it forever.
- **Use the provider cache TTL as the warm window.** Rejected: `ProviderSnapshotService` does not know the provider of a key, and a stored snapshot is rewritten at most every 24 h when unchanged, so its `fetchedAt` often exceeds a 24 h TTL and the warm start would miss on the very days it is needed.
- **Persist the provider caches (Redis, Firestore).** Rejected: new infrastructure, and Memorystore has no free tier. The snapshots already hold the assembled payloads.
- **Keep one instance warm (`min-instances=1`).** Rejected: it costs money.

## Risks

- **Older data after a cold start.** A warm-started payload can be up to 7 days old until the refresh lands (usually seconds later). The web caches a page for 24 h, so a page regenerated from a warm start shows the snapshot until its next revalidation. Accepted: the providers publish yearly or monthly series, and the web already shows snapshots of that age silently.
- **A refresh on a throttled CPU.** Cloud Run limits the CPU when no request is in flight, so a refresh can stall until the next request. Its timeouts may then fire, which only logs a warning; the next request runs `load()` again.
- **Tests that assumed "a healthy cold start never reads".** They change with this requirement; the disabled store answers `read` with `undefined` without network.
