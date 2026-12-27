# Design: Dependabot ignore for the semantic-release plugin majors

One wildcard entry, `@semantic-release/*`, instead of one entry per plugin: the plugins share the blocker and are unblocked together, and `@sentry/*` already uses the same form. Minors and patches still arrive in `minor-and-patch`.

When the project moves to Node 26, delete the `semantic-release`, `@semantic-release/*` and `conventional-changelog-conventionalcommits` entries together and upgrade them as one change, verified with a release dry run that reaches `generateNotes`.
