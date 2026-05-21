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

