## MODIFIED Requirements

### Requirement: Change validation is guaranteed by the SDD flow

With E2E out of the local hook, the primary validation guarantor SHALL be the SDD flow: the `@tester` Verify step runs the full unit suites with coverage AND, for changes that warrant E2E (user-facing / behavioral / significant, as encoded in the approved spec's tasks), the E2E specs the change affects, or the full E2E suite when the change is cross-cutting or its scope is unclear. `@spec-writer` includes E2E tasks in `tasks.md` discretionally by the same change-type criterion (when in doubt, ask the user). CI remains the unconditional safety net and SHALL be green before a change is merged; the hook is the fast gate. The contract is recorded in `AGENTS.md` (Validate step gate, "Local test runs" and pre-PR checklist), `CLAUDE.md` (Validation step), `.claude/agents/tester.md`, `.opencode/agents/tester.md`, and `.opencode/agents/spec-writer.md`.

#### Scenario: A user-facing change is validated with E2E before closing

- **GIVEN** an approved change whose tasks include an E2E gate (user-facing / behavioral change)
- **WHEN** the SDD Validate step runs
- **THEN** @tester runs the full unit suites with coverage and the affected E2E specs on `chromium-desktop`, plus their `@smoke` tests in every project when render or layout changes, and the change is not closed while an E2E failure is unresolved

#### Scenario: A cross-cutting change is validated with the full suite

- **GIVEN** an approved change that is cross-cutting, or whose affected E2E specs are unclear
- **WHEN** the SDD Validate step runs
- **THEN** @tester runs the full E2E suite, all browser projects, once at the end

#### Scenario: A partial run does not count as a pass

- **GIVEN** an E2E run that stopped at `--max-failures` or repeated only failures with `--last-failed`
- **WHEN** the repeated tests pass
- **THEN** the scoped command is run complete before the change is closed

#### Scenario: A no-behavior change skips E2E at validation

- **GIVEN** an approved change with no behavioral surface (e.g. docs-only or developer-tooling only)
- **WHEN** the SDD Validate step runs
- **THEN** lint + build + unit tests suffice for the gate, and E2E coverage remains provided by CI on push
