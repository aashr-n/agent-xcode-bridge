# Architecture

`agent-xcode-bridge` is a GitHub-native command and policy layer for Apple-platform agent workflows.

```mermaid
flowchart LR
  User["Human or agent comments in GitHub"] --> Bridge["agent-xcode-bridge action"]
  Bridge --> Agent["Agent handoff comment"]
  Bridge --> ASC["App Store Connect API"]
  ASC --> Xcode["Xcode Cloud"]
  Xcode --> ASC
  Bridge --> GitHub["GitHub issue or PR thread"]
  Agent --> GitHub
  ASC --> Bridge
```

## Main Modules

- `src/commands.ts`: Fixed allowlist command parser.
- `src/config.ts`: YAML config loader and validator.
- `src/github.ts`: Octokit helpers for issue data, comments, and permissions.
- `src/agentHandoff.ts`: Provider-agnostic agent handoff comment builder.
- `src/permissions.ts`: Maintainer permission checks for TestFlight.
- `src/appstoreconnect.ts`: App Store Connect JWT creation and Xcode Cloud `ciBuildRuns` client.
- `src/index.ts`: GitHub Action entrypoint and command coordinator.

## Boundary

GitHub remains the task and review interface. Agents are addressed through comments and can be replaced by changing config. Xcode Cloud remains responsible for Apple-native build, test, archive, signing, and TestFlight distribution behavior.
