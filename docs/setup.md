# Setup

`agent-xcode-bridge` is installed into an Apple app repository as a GitHub workflow plus config files.

## 1. Configure Xcode Cloud

Set up Xcode Cloud once through Xcode and App Store Connect. Create at least two workflows:

- A build/test validation workflow.
- An archive/distribute workflow intended for TestFlight.

Record each workflow ID from the App Store Connect Xcode Cloud URL.

## 2. Create App Store Connect API Credentials

Create an App Store Connect API key with access to the app and Xcode Cloud workflows.

Store these values as GitHub Actions secrets:

- `ASC_KEY_ID`
- `ASC_ISSUER_ID`
- `ASC_PRIVATE_KEY`

Keep the private key in GitHub Secrets. Do not commit it or provide it to agents.

## 3. Add Bridge Configuration

Copy `templates/agent-xcode.yml` to `.agent-xcode.yml` in your app repository.

Fill in:

- `xcodeCloud.buildWorkflowId`
- `xcodeCloud.testflightWorkflowId`
- `xcodeCloud.defaultBranch`
- Agent mentions and enabled flags.

Xcode Cloud's build-start API starts a configured workflow by workflow ID. Configure branch/source behavior in Xcode Cloud itself.

## 4. Add Repository Agent Rules

Copy `templates/AGENTS.ios.md` to `AGENTS.md` and adjust it for your app.

Optional: install or copy `skills/codex-xcode-cloud/SKILL.md` wherever your Codex environment loads project skills.

## 5. Add the GitHub Actions Workflow

Copy `examples/github-action.yml` into `.github/workflows/agent-xcode-bridge.yml`.

The workflow listens to issue and PR comments. The bridge parses commands, posts agent handoff comments, creates App Store Connect JWTs for Xcode commands, and calls Xcode Cloud directly.
