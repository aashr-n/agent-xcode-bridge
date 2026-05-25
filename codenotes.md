# Code Notes

## Current State
- **Project**: `agent-xcode-bridge`
- **Description**: GitHub Action for orchestrating AI agent handoffs and Xcode Cloud workflows via issue/PR comments.
- **Version**: 0.1.0 (pre-release, no tags yet)
- **Status**: Typecheck ✅ | Tests 17/17 ✅ | Build ✅ | Audit 0 vulnerabilities ✅
- **dist/ committed**: Yes, in sync with source.

## Build Verification (2026-05-25)
- `npm run typecheck` — clean
- `npm test` — 17 tests, 3 files, all pass (vitest 4.1.7)
- `npm run build` — ncc bundle 462kB, no errors
- `npm audit` — 0 vulnerabilities

## Architecture
8 source files in `src/`, 3 test files in `test/`. Single-action GitHub Action (`action.yml` → `dist/index.js`).

## Issues Found
1. **Unused exports in github.ts**: `getPullRequestRef`, `listCheckRunsForRef`, `PullRequestRef`, `CheckRunSummary` — exported but never imported anywhere. Scaffolded for future `/xcode status` on PR check runs but currently dead code.
2. **Unused class in appstoreconnect.ts**: `MockAppStoreConnectClient` — exported but never used in tests or production.
3. **Stale docs**: `docs/codex-cloud-handoff.md` line 79 says "12 tests" — actual count is now 17.
4. **Missing test coverage**:
   - No tests for `agentHandoff.ts` (`selectAgentForCommand`, `buildAgentHandoffComment`)
   - No tests for `permissions.ts` (`assertCanStartTestFlight`, `hasMaintainerPermission`)
   - No tests for `actionRuntime.ts` (`getInput`, `loadActionContext`, `setFailed`)
   - No integration/e2e tests for `index.ts` main flow
5. **No real Apple validation**: `POST /v1/ciBuildRuns` body shape is untested against a real Xcode Cloud account.
6. **Git state**: `package-lock.json` modified, `codenotes.md` and `test/appstoreconnect.test.ts` untracked. No tags/releases yet.
7. **`.gitignore` doesn't exclude `dist/`**: Intentional (GitHub Actions requires committed dist), but the build output changes with every rebuild — needs discipline to only commit dist on release.

## Next Steps
- See conversation for prioritized recommendations.
