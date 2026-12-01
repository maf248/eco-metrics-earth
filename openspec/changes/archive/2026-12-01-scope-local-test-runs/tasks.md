## 1. Rules

- [x] 1.1 Add "Local test runs" to `AGENTS.md` and point the Validate step, the pre-PR checklist and the push workflow notes to it
- [x] 1.2 Update the `tester`, `coder` and `reviewer` prompts in `.claude/agents/` and `.opencode/agents/`

## 2. Verification

- [x] 2.1 Check with `--list` that Nx forwards every documented flag
- [x] 2.2 Check the heavy-run detection against real Jest and Playwright runs and the process title of a real `next build`
- [x] 2.3 Run one scoped E2E spec with the documented command
- [x] 2.4 `npm run format:check`, `npm run lint`, `npm run build`, `npm run test` and `npx openspec validate scope-local-test-runs`
- [x] 2.5 Check `--last-failed` through Nx with a real failing test
