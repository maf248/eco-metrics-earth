## ADDED Requirements

### Requirement: The API logs how long the process took to become ready

`main.ts` SHALL log one `INFO` entry right after `app.listen` resolves, with the message `API ready in <n> ms` and the field `processUptimeMs`, the whole milliseconds of `process.uptime()`. It measures module loading, Sentry initialisation and the Nest bootstrap together, from the start of the process.

#### Scenario: Ready entry after listen

- **GIVEN** the API boots with a captured log stream
- **WHEN** `app.listen` resolves
- **THEN** exactly one `INFO` entry has a message starting with `API ready in` and a non-negative integer `processUptimeMs`

### Requirement: Process warnings carry their stack

The `Dockerfile` `CMD` SHALL start Node with `--trace-warnings` next to `--enable-source-maps`, so a process warning such as `MaxListenersExceededWarning` is written to stderr with its stack and reaches Cloud Logging.

#### Scenario: The image starts with both flags

- **WHEN** the `Dockerfile` is read
- **THEN** its `CMD` is `["node", "--enable-source-maps", "--trace-warnings", "main.js"]`
