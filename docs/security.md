# Security

The bridge is intentionally narrow. It maps a fixed set of GitHub comment commands to GitHub comments and App Store Connect API calls.

## Secrets

App Store Connect credentials are read from environment variables:

- `ASC_KEY_ID`
- `ASC_ISSUER_ID`
- `ASC_PRIVATE_KEY`

The bridge never prints these values. Error messages are intentionally generic around App Store Connect failures.

## Fail-Closed Behavior

The action fails closed when:

- `.agent-xcode.yml` is missing.
- Required config fields are invalid.
- `GITHUB_TOKEN` is missing.
- App Store Connect environment variables are missing for Xcode Cloud commands.
- GitHub permission cannot be verified for `/xcode testflight`.

## Command Safety

Only these commands are recognized:

- `/implement`
- `/codex`
- `/claude`
- `/jules`
- `/xcode build`
- `/xcode testflight`
- `/xcode status`

The bridge does not execute arbitrary shell commands and does not execute agent-generated code.

## TestFlight Permission

When `permissions.requireMaintainerForTestFlight` is `true`, `/xcode testflight` requires GitHub `maintain` or `admin` permission.

This is stricter than ordinary write permission because TestFlight workflows may archive and distribute builds outside the repository.

