# Tasks: Dependabot ignore for the semantic-release plugin majors

- [x] 1. Add the `@semantic-release/*` semver-major ignore to `.github/dependabot.yml` and update the `conventional-changelog-conventionalcommits` comment.
- [x] 2. Pin the entry in `apps/api/__tests__/scripts/dependabot-config.test.ts`.
- [x] 3. Update the ignore list in `AGENTS.md` and the blocked items in `ROADMAP.md`.
- [x] 4. Run format check, lint, typecheck, build, unit tests and `openspec validate --strict`. No E2E: no app code changes.
