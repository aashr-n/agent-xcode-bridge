import { getInput, info, loadActionContext, setFailed } from "./actionRuntime.js";
import { buildAgentHandoffComment, selectAgentForCommand } from "./agentHandoff.js";
import {
  AppStoreConnectApiClient,
  getAppStoreConnectCredentialsFromEnv,
  type AppStoreConnectClient
} from "./appstoreconnect.js";
import {
  formatStartedBuildComment,
  formatStatusComment,
  parseStatusLimit
} from "./buildRunComments.js";
import { parseCommand } from "./commands.js";
import { loadConfig } from "./config.js";
import {
  createGitHubClient,
  getIssueTask,
  postIssueComment,
  type RepoRef
} from "./github.js";
import { assertCanStartTestFlight } from "./permissions.js";

async function run(): Promise<void> {
  const context = await loadActionContext();
  const commentBody = context.event.comment?.body;
  const issue = context.event.issue;

  if (!commentBody || !issue?.number) {
    info("No issue or pull request comment found in this event.");
    return;
  }

  const command = parseCommand(commentBody);

  if (!command) {
    info("No agent-xcode-bridge command found.");
    return;
  }

  const token = requiredEnv("GITHUB_TOKEN");
  const octokit = createGitHubClient(token);
  const repo: RepoRef = context.repo;
  const issueNumber = issue.number;
  const config = await loadConfig(getInput("config-path", ".agent-xcode.yml"));

  if (command.type === "agent") {
    const task = await getIssueTask(octokit, repo, issueNumber);
    const agent = selectAgentForCommand(command, config);
    await postIssueComment(
      octokit,
      repo,
      issueNumber,
      buildAgentHandoffComment({
        agent,
        issueTitle: task.title,
        issueBody: task.body
      })
    );
    return;
  }

  const ascClient = createAppStoreConnectClient();

  if (command.action === "build") {
    const runResult = await ascClient.startBuildRun({
      workflowId: config.xcodeCloud.buildWorkflowId
    });

    await postIssueComment(
      octokit,
      repo,
      issueNumber,
      formatStartedBuildComment("build", runResult, config.xcodeCloud.buildWorkflowId)
    );
    return;
  }

  if (command.action === "testflight") {
    const username = context.event.comment?.user?.login;
    if (!username) {
      throw new Error("Unable to identify the GitHub user who requested /xcode testflight.");
    }

    await assertCanStartTestFlight({
      config,
      octokit,
      repo,
      username
    });

    const runResult = await ascClient.startBuildRun({
      workflowId: config.xcodeCloud.testflightWorkflowId
    });

    await postIssueComment(
      octokit,
      repo,
      issueNumber,
      formatStartedBuildComment("TestFlight", runResult, config.xcodeCloud.testflightWorkflowId)
    );
    return;
  }

  const limit = parseStatusLimit(getInput("status-limit", "5"));
  const runs = await ascClient.listBuildRuns({ limit });
  await postIssueComment(octokit, repo, issueNumber, formatStatusComment(runs));
}

function createAppStoreConnectClient(): AppStoreConnectClient {
  const credentials = getAppStoreConnectCredentialsFromEnv();
  return new AppStoreConnectApiClient(credentials);
}

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}.`);
  }

  return value.trim();
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "agent-xcode-bridge failed.";
  setFailed(message);
});
