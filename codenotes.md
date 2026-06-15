# Code Notes

## Current State
- **Project**: `agent-xcode-bridge`
- **Description**: GitHub Action for orchestrating AI agent handoffs and Xcode Cloud workflows via issue/PR comments.
- **Version**: 0.1.0 (pre-release, no tags yet)
- **Status**: Typecheck ✅ | Tests 42/42 ✅ | Build ✅ | Audit 0 vulnerabilities ✅
- **dist/ committed**: Yes, in sync with source.

## Build Verification (2026-06-15)
- `npm run typecheck` — clean
- `npm test` — 42 tests, 7 files, all pass (vitest 4.1.7)
- `npm run build` — ncc bundle ~460kB, no errors
- `npm audit` — 0 vulnerabilities

## Architecture
9 source files in `src/`, 7 test files in `test/`. Single-action GitHub Action
(`action.yml` → `dist/index.js`). Comment formatting lives in
`src/buildRunComments.ts` so the action entrypoint stays thin and the
formatters are unit-testable without importing the top-level `run()` side effect.

## Test Coverage
- `commands.ts` — command parsing allowlist.
- `config.ts` — YAML load + validation, fail-closed behavior.
- `appstoreconnect.ts` — JWT shape, env credential handling, request/response normalization, API error path.
- `agentHandoff.ts` — default/explicit agent selection, disabled-agent rejection, handoff comment body.
- `permissions.ts` — maintainer gate, fail-closed lookup, opt-out path.
- `actionRuntime.ts` — input resolution, event/repo context parsing, fail-closed env, `setFailed` escaping.
- `buildRunComments.ts` — started-build and status comment formatting, status-limit clamping.

## Resolved Cleanups (was "Issues Found")
1. Removed unused PR check-run scaffolding from `github.ts`
   (`getPullRequestRef`, `listCheckRunsForRef`, `PullRequestRef`, `CheckRunSummary`).
2. Removed unused `MockAppStoreConnectClient` from `appstoreconnect.ts`.
3. Doc test counts refreshed (`docs/codex-cloud-handoff.md`).
4. Added tests for `agentHandoff`, `permissions`, `actionRuntime`, and `buildRunComments`.
5. Aligned `skills/codex-xcode-cloud/SKILL.md` `/xcode status` wording with the
   implemented Xcode Cloud build-run status (not PR check runs).
6. `npm audit fix` resolved a high-severity dev-only `vite` advisory (via vitest).

## Remaining (requires a real Apple account — out of scope for code)
- Validate `POST /v1/ciBuildRuns` and `GET /v1/ciBuildRuns` against a live
  Xcode Cloud workflow, then tag the first release with committed `dist/`.

## Note on dist/
`.gitignore` intentionally does not exclude `dist/` — GitHub Actions runs the
committed bundle. Rebuild with `npm run build` and commit `dist/` whenever
`src/` changes.
