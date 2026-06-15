---
name: codex-xcode-cloud
description: Use when working on Apple-platform GitHub issues or PRs that use agent-xcode-bridge and Xcode Cloud. Guides Codex to request Xcode Cloud validation through GitHub comments instead of direct App Store Connect access.
---

# Codex Xcode Cloud Workflow

Use GitHub as the control interface. Do not request or use App Store Connect secrets.

## Standard Flow

1. Implement the requested Apple-platform change on a branch.
2. Open a focused pull request.
3. Comment `/xcode build` on the PR.
4. Wait for bridge or Xcode Cloud results in GitHub.
5. If validation fails, inspect the failure, push a fix commit, and request validation again.
6. Do not comment `/xcode testflight` unless the user explicitly asks for TestFlight distribution.

## Safety Rules

- Do not edit signing, provisioning, entitlements, bundle IDs, or App Store metadata unless explicitly requested.
- Do not claim completion before Xcode Cloud validation is visible in GitHub.
- Use `/xcode status` to request recent Xcode Cloud build run status.
- Keep the PR scoped to the issue or user request.

