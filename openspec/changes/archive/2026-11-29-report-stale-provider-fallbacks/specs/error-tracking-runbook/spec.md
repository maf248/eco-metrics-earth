## MODIFIED Requirements

### Requirement: Existing docs and examples describe the new configuration

`apps/api/.env.example`, `apps/web/.env.example` and the environment tables of `README.md` SHALL list every new variable, and `docs/deploy/cloud-run.md`, `docs/deploy/vercel.md` and `AGENTS.md` SHALL link to or summarize the Sentry conventions, including that `AllExceptionsFilter` and `ProviderFallbackReporter` are the only API capture points.

#### Scenario: Env documentation is in sync

- **WHEN** the env examples and README tables are compared with the API schema and the web code
- **THEN** `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE`, `NEXT_PUBLIC_SENTRY_DSN` and `SENTRY_AUTH_TOKEN` each appear with a default and a description

## ADDED Requirements

### Requirement: The runbook explains provider alerts

`docs/deploy/sentry.md` SHALL state which two issues a provider failure opens (`provider-fallback` per snapshot key and `provider-unavailable`), why both use level `error`, when the failure is detected, and that the issue has to be resolved after the provider recovers so that the next outage sends an email again.

#### Scenario: Provider alerts are documented

- **WHEN** a maintainer receives a provider alert and opens the runbook
- **THEN** it says what the page shows meanwhile, how to check the provider and to resolve the issue after it recovers
