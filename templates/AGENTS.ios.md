# AGENTS.md

Repository rules for AI coding agents working on this Apple-platform app:

- Work on a branch, not main.
- Open a pull request for every implementation task.
- Keep each change focused on the GitHub issue or PR request.
- Do not edit signing, provisioning, entitlements, bundle IDs, or App Store metadata unless explicitly requested.
- Do not change Xcode Cloud workflow configuration unless explicitly requested.
- Wait for Xcode Cloud validation before claiming completion.
- If Xcode Cloud fails, inspect the failure and push a fix commit.
- Prefer small, reviewable commits.
- Explain any user-visible behavior change in the PR description.

