import { Octokit } from "@octokit/rest";

export interface RepoRef {
  owner: string;
  repo: string;
}

export interface IssueTask {
  title: string;
  body: string;
  htmlUrl: string;
}

export interface PullRequestRef {
  headRef: string;
  headSha: string;
  htmlUrl: string;
}

export interface CheckRunSummary {
  name: string;
  status: string;
  conclusion?: string;
  detailsUrl?: string;
  startedAt?: string;
  completedAt?: string;
  appName?: string;
}

export type GitHubClient = InstanceType<typeof Octokit>;

export function createGitHubClient(token: string): GitHubClient {
  return new Octokit({ auth: token });
}

export async function postIssueComment(
  octokit: GitHubClient,
  repo: RepoRef,
  issueNumber: number,
  body: string
): Promise<void> {
  await octokit.issues.createComment({
    owner: repo.owner,
    repo: repo.repo,
    issue_number: issueNumber,
    body
  });
}

export async function getIssueTask(octokit: GitHubClient, repo: RepoRef, issueNumber: number): Promise<IssueTask> {
  const response = await octokit.issues.get({
    owner: repo.owner,
    repo: repo.repo,
    issue_number: issueNumber
  });

  return {
    title: response.data.title,
    body: response.data.body ?? "",
    htmlUrl: response.data.html_url
  };
}

export async function getCollaboratorPermission(
  octokit: GitHubClient,
  repo: RepoRef,
  username: string
): Promise<string> {
  const response = await octokit.repos.getCollaboratorPermissionLevel({
    owner: repo.owner,
    repo: repo.repo,
    username
  });

  return response.data.permission;
}

export async function getPullRequestRef(
  octokit: GitHubClient,
  repo: RepoRef,
  pullNumber: number
): Promise<PullRequestRef> {
  const response = await octokit.pulls.get({
    owner: repo.owner,
    repo: repo.repo,
    pull_number: pullNumber
  });

  return {
    headRef: response.data.head.ref,
    headSha: response.data.head.sha,
    htmlUrl: response.data.html_url
  };
}

export async function listCheckRunsForRef(
  octokit: GitHubClient,
  repo: RepoRef,
  ref: string,
  limit: number
): Promise<CheckRunSummary[]> {
  const response = await octokit.checks.listForRef({
    owner: repo.owner,
    repo: repo.repo,
    ref,
    per_page: Math.max(1, Math.min(limit, 20))
  });

  return response.data.check_runs.map((run) => ({
    name: run.name,
    status: run.status,
    conclusion: run.conclusion ?? undefined,
    detailsUrl: run.details_url ?? undefined,
    startedAt: run.started_at ?? undefined,
    completedAt: run.completed_at ?? undefined,
    appName: run.app?.name
  }));
}
