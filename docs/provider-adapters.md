# Provider Adapters

v0 does not call Codex, Claude, Jules, or any other agent API directly.

Instead, the bridge posts standardized provider-specific comments such as:

```text
@codex Please implement this issue as a pull request.

Task:
<issue title and body>

Repository rules:
- Work on a branch, not main.
- Open a PR.
- Keep the change focused.
- Do not edit signing, provisioning, entitlements, bundle IDs, or App Store metadata unless explicitly requested.
- Wait for Xcode Cloud validation before claiming completion.
- If Xcode Cloud fails, inspect the failure and push a fix commit.
```

Agent cloud apps can also use the bridge directly by commenting `/xcode build`, `/xcode status`, or `/xcode testflight` on GitHub issues and PRs.

## v0 Adapter Contract

An agent config entry contains:

- `command`: The explicit GitHub comment command.
- `mention`: The GitHub mention that should receive the handoff.
- `enabled`: Whether the agent can be used.

## Skills

The optional `skills/codex-xcode-cloud/SKILL.md` file teaches Codex to use GitHub comments as the Xcode Cloud interface. That keeps App Store Connect secrets in GitHub Actions rather than in agent environments.

Equivalent Claude/Jules instructions can use the same command contract.

