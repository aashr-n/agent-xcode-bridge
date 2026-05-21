import type { BridgeConfig } from "./config.js";
import { getCollaboratorPermission, type GitHubClient, type RepoRef } from "./github.js";

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermissionError";
  }
}

export interface TestFlightPermissionInput {
  config: BridgeConfig;
  octokit: GitHubClient;
  repo: RepoRef;
  username: string;
}

export async function assertCanStartTestFlight(input: TestFlightPermissionInput): Promise<void> {
  if (!input.config.permissions.requireMaintainerForTestFlight) {
    return;
  }

  let permission: string;

  try {
    permission = await getCollaboratorPermission(input.octokit, input.repo, input.username);
  } catch {
    throw new PermissionError("Unable to verify GitHub permission for /xcode testflight.");
  }

  if (!hasMaintainerPermission(permission)) {
    throw new PermissionError("/xcode testflight requires maintainer or admin permission.");
  }
}

export function hasMaintainerPermission(permission: string): boolean {
  return permission === "admin" || permission === "maintain";
}

