# agent-xcode-bridge

`agent-xcode-bridge` is a GitHub Action, not a hosted SaaS. It gives Apple-platform teams a stable GitHub command interface for AI agent handoffs and Xcode Cloud build, test, archive, and TestFlight workflows.

GitHub is the task and review interface. AI coding agents are interchangeable workers. Xcode Cloud remains the Apple-native build, test, archive, and distribution authority.

The bridge does not replace Xcode Cloud, host AI coding agents, execute arbitrary shell commands, or run agent-generated code. It posts standardized GitHub comments that hand work to configured providers, then uses the App Store Connect API directly to start and inspect Xcode Cloud build runs.

## What It Enables

After setup, daily Apple app development workflows can be driven from any device that can access GitHub:

1. Create a GitHub issue: "Make the start button pink."
2. Comment: `/implement`
3. Bridge comments: `@codex Please implement this issue as a pull request...`
4. Agent opens a PR.
5. Comment: `/xcode build`
6. Xcode Cloud validates.
7. Comment: `/xcode status`
8. Bridge comments recent Xcode Cloud build status.
9. Maintainer comments: `/xcode testflight`
10. Xcode Cloud archives and distributes to TestFlight through the configured workflow.

## Requirements

You probably need:

- An Apple Developer account.
- Xcode Cloud configured once through Xcode and App Store Connect.
- App Store Connect API credentials with access to Xcode Cloud resources.
- A GitHub repository for your Apple app.

## Install

Do not clone this repository into your app. Install the bridge by adding a workflow to your Apple app repository.

```yaml
name: Agent Xcode Bridge

on:
  issue_comment:
    types: [created]

permissions:
  contents: read
  issues: write
  pull-requests: write

jobs:
  bridge:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: your-org/agent-xcode-bridge@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ASC_KEY_ID: ${{ secrets.ASC_KEY_ID }}
          ASC_ISSUER_ID: ${{ secrets.ASC_ISSUER_ID }}
          ASC_PRIVATE_KEY: ${{ secrets.ASC_PRIVATE_KEY }}
```

Your app repo should look roughly like this:

```text
my-apple-app/
  .github/
    workflows/
      agent-xcode-bridge.yml
  .agent-xcode.yml
  AGENTS.md
  MyApp.xcodeproj
  MyApp/
```

Start from:

- [`examples/github-action.yml`](examples/github-action.yml)
- [`templates/agent-xcode.yml`](templates/agent-xcode.yml)
- [`templates/AGENTS.ios.md`](templates/AGENTS.ios.md)
- Optional Codex skill: [`skills/codex-xcode-cloud/SKILL.md`](skills/codex-xcode-cloud/SKILL.md)
- Handoff notes for Codex Cloud: [`docs/codex-cloud-handoff.md`](docs/codex-cloud-handoff.md)

## Commands

| Command | Behavior |
| --- | --- |
| `/implement` | Uses the default configured agent. |
| `/codex` | Uses the configured Codex handoff target. |
| `/claude` | Uses the configured Claude handoff target. |
| `/jules` | Uses the configured Jules handoff target. |
| `/xcode build` | Starts the configured Xcode Cloud build workflow. |
| `/xcode testflight` | Starts the configured Xcode Cloud workflow intended to archive and distribute to TestFlight. |
| `/xcode status` | Fetches and comments recent Xcode Cloud build status. |

Agent selection priority in v0:

1. Explicit commands: `/codex`, `/claude`, `/jules`
2. Default command: `/implement` uses `agents.default`
3. Future feature: issue labels such as `agent:codex`

Label routing is intentionally not implemented in v0.

## Configuration

Copy `templates/agent-xcode.yml` to `.agent-xcode.yml` in your app repository and fill in the Xcode Cloud workflow IDs.

```yaml
xcodeCloud:
  buildWorkflowId: "YOUR_BUILD_WORKFLOW_ID"
  testflightWorkflowId: "YOUR_TESTFLIGHT_WORKFLOW_ID"
  defaultBranch: "main"
agents:
  default: codex
  codex:
    command: "/codex"
    mention: "@codex"
    enabled: true
  claude:
    command: "/claude"
    mention: "@claude"
    enabled: true
  jules:
    command: "/jules"
    mention: "@jules"
    enabled: false
permissions:
  requireMaintainerForTestFlight: true
```

Xcode Cloud's build-start API starts a configured workflow by workflow ID. Configure branch/source behavior in Xcode Cloud itself.

## Security Model

- App Store Connect secrets are read only from environment variables.
- Secrets are never printed.
- Missing config fails closed.
- Missing required environment variables fail closed for Xcode Cloud commands.
- `/xcode testflight` requires maintainer-level GitHub permission when configured.
- Commands are parsed from a fixed allowlist.
- No arbitrary shell commands are accepted or executed.
- Agent commands only post provider handoff comments in v0.

See [`docs/security.md`](docs/security.md) for more detail.

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

The action entrypoint is `src/index.ts`. Release builds are bundled to `dist/index.js` by `npm run build`.
