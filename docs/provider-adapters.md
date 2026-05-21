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

This keeps agent orchestration provider-agnostic and avoids baking one vendor into the action.

## v0 Adapter Contract

An agent config entry contains:

- `command`: The explicit GitHub comment command.
- `mention`: The GitHub mention that should receive the handoff.
- `enabled`: Whether the agent can be used.

## Future Adapter Shape

Direct provider integrations should live behind a narrow adapter interface:

```ts
interface AgentProviderAdapter {
  handoff(input: AgentHandoffInput): Promise<AgentHandoffResult>;
}
```

Adapters should preserve the same repository safety rules and should not execute unreviewed generated code inside the bridge action.

