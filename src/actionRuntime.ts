import { readFile } from "node:fs/promises";
import type { RepoRef } from "./github.js";

export interface GitHubCommentEvent {
  comment?: {
    body?: string;
    user?: {
      login?: string;
    };
  };
  issue?: {
    number?: number;
    pull_request?: unknown;
  };
}

export interface ActionContext {
  event: GitHubCommentEvent;
  repo: RepoRef;
}

export function getInput(name: string, defaultValue = "", env: NodeJS.ProcessEnv = process.env): string {
  const actionEnvName = `INPUT_${name.replace(/ /g, "_").toUpperCase()}`;
  const localEnvName = `INPUT_${name.replace(/[- ]/g, "_").toUpperCase()}`;
  return env[actionEnvName] ?? env[localEnvName] ?? defaultValue;
}

export function info(message: string): void {
  console.log(message);
}

export function setFailed(message: string): void {
  console.error(`::error::${escapeWorkflowCommand(message)}`);
  process.exitCode = 1;
}

export async function loadActionContext(env: NodeJS.ProcessEnv = process.env): Promise<ActionContext> {
  const eventPath = requiredEnv(env, "GITHUB_EVENT_PATH");
  const repository = requiredEnv(env, "GITHUB_REPOSITORY");
  const [owner, repo] = repository.split("/");

  if (!owner || !repo) {
    throw new Error("GITHUB_REPOSITORY must be in owner/repo format.");
  }

  const contents = await readFile(eventPath, "utf8");
  const event = JSON.parse(contents) as GitHubCommentEvent;

  return {
    event,
    repo: {
      owner,
      repo
    }
  };
}

function requiredEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];

  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}.`);
  }

  return value.trim();
}

function escapeWorkflowCommand(message: string): string {
  return message.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}
