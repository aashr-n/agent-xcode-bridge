# Setup

`agent-xcode-bridge` is installed into your Apple app repository as a GitHub Action.

## 1. Configure Xcode Cloud

Set up Xcode Cloud once through Xcode and App Store Connect. Create at least two workflows:

- A build/test validation workflow.
- An archive/distribute workflow intended for TestFlight.

Record the workflow IDs for `.agent-xcode.yml`.

## 2. Create App Store Connect API Credentials

Create an App Store Connect API key with access to the Xcode Cloud resources used by your app.

Store the values as GitHub Actions secrets:

- `ASC_KEY_ID`
- `ASC_ISSUER_ID`
- `ASC_PRIVATE_KEY`

Keep the private key in GitHub Secrets. Do not commit it.

## 3. Add Bridge Configuration

Copy `templates/agent-xcode.yml` to `.agent-xcode.yml` in your app repository.

Fill in:

- `xcodeCloud.buildWorkflowId`
- `xcodeCloud.testflightWorkflowId`
- `xcodeCloud.defaultBranch`
- Agent mentions and enabled flags.

## 4. Add Repository Agent Rules

Copy `templates/AGENTS.ios.md` to `AGENTS.md` and adjust it for your app.

Agents should be told not to modify signing, provisioning, entitlements, bundle IDs, or App Store metadata unless explicitly requested.

## 5. Add the GitHub Actions Workflow

Copy `examples/github-action.yml` into `.github/workflows/agent-xcode-bridge.yml`.

The workflow listens to new issue and PR comments and runs the bridge command parser.

