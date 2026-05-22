# Codex Cloud Handoff Notes

Current project direction: keep `agent-xcode-bridge` fully in-house. Do not reintroduce dependency on external GitHub Actions for App Store Connect token generation or Xcode Cloud dispatch.

## Current Shape

- `src/index.ts` is the GitHub Action entrypoint.
- `src/commands.ts` parses the fixed slash-command allowlist.
- `src/config.ts` loads and validates `.agent-xcode.yml`.
- `src/agentHandoff.ts` builds provider-specific agent comments for `/implement`, `/codex`, `/claude`, and `/jules`.
- `src/permissions.ts` enforces maintainer/admin permission for `/xcode testflight` when configured.
- `src/appstoreconnect.ts` is the in-house App Store Connect client.
- `examples/github-action.yml` is intentionally a single workflow step using `your-org/agent-xcode-bridge@v0`.
- `skills/codex-xcode-cloud/SKILL.md` tells Codex-style agents to request Xcode Cloud through GitHub comments, not direct Apple credentials.

## Important Product Rule

Agents should never receive App Store Connect credentials. Agents interact through GitHub comments:

- `/xcode build`
- `/xcode status`
- `/xcode testflight`

The GitHub Action owns the privileged Apple API path using GitHub Actions secrets:

- `ASC_KEY_ID`
- `ASC_ISSUER_ID`
- `ASC_PRIVATE_KEY`

## In-House Xcode Cloud Path

`src/appstoreconnect.ts` currently implements:

- App Store Connect JWT creation using Node built-in `crypto`.
- `POST /v1/ciBuildRuns`
- `GET /v1/ciBuildRuns`
- `GET /v1/ciBuildRuns/{id}`
- A `MockAppStoreConnectClient` for future tests.

No new JWT npm package is required.

## Known Validation Gap

The code follows Apple's documented simple start-build body:

```json
{
  "data": {
    "type": "ciBuildRuns",
    "attributes": {},
    "relationships": {
      "workflow": {
        "data": {
          "type": "ciWorkflows",
          "id": "WORKFLOW_ID"
        }
      }
    }
  }
}
```

This must still be tested against a real Apple Developer account and Xcode Cloud workflow.

Apple's simple start-build API starts a configured workflow by workflow ID. Do not claim arbitrary branch selection by branch name unless a real App Store Connect validation proves the correct request shape. For now, branch/source behavior should be configured inside Xcode Cloud.

## Next Steps For Codex Cloud

1. Keep the one-action install path in `README.md` and `examples/github-action.yml`.
2. Add focused tests for `src/appstoreconnect.ts`, especially JWT shape and response normalization.
3. Add integration-test fixtures for GitHub `issue_comment` payloads.
4. Validate `POST /v1/ciBuildRuns` against a real Xcode Cloud workflow.
5. Validate `/xcode status` against real `GET /v1/ciBuildRuns` output.
6. Confirm the required App Store Connect API key role/permissions and document them in `docs/setup.md`.
7. After real validation, tag the first release with committed `dist/`.

## Verification Last Run Locally

- `npm test`: passed, 12 tests.
- `npm run typecheck`: passed.
- `npm run build`: passed and regenerated `dist/`.

