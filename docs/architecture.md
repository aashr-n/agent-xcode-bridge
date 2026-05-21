# Architecture

`agent-xcode-bridge` is a GitHub Action that runs on `issue_comment` events.

```mermaid
flowchart LR
  User["Developer comments in GitHub"] --> Action["agent-xcode-bridge action"]
  Action --> Parser["Command parser"]
  Parser --> Agent["Agent handoff comment"]
  Parser --> ASC["App Store Connect client"]
  Agent --> GitHub["GitHub issue or PR thread"]
  ASC --> Xcode["Xcode Cloud"]
  Xcode --> ASC
  ASC --> GitHub
```

## Main Modules

- `src/commands.ts`: Fixed allowlist command parser.
- `src/config.ts`: YAML config loader and validator.
- `src/github.ts`: Octokit helpers for issue data, comments, and permissions.
- `src/agentHandoff.ts`: Provider-agnostic agent handoff comment builder.
- `src/permissions.ts`: Maintainer permission checks for TestFlight.
- `src/appstoreconnect.ts`: JWT creation and mockable App Store Connect client interface.
- `src/index.ts`: GitHub Action entrypoint.

## Boundaries

GitHub remains the task and review interface. Agents are addressed through comments and can be replaced by changing config. Xcode Cloud remains responsible for Apple-native build, test, archive, signing, and TestFlight distribution behavior.

The App Store Connect API client includes real JWT creation and endpoint structure for `ciBuildRuns`. The exact create body for branch selection is isolated behind the client so it can be completed without changing command handling.

