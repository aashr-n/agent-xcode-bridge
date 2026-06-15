import { describe, expect, it, vi } from "vitest";
import type { BridgeConfig } from "../src/config.js";
import type { GitHubClient, RepoRef } from "../src/github.js";
import { PermissionError, assertCanStartTestFlight, hasMaintainerPermission } from "../src/permissions.js";

const repo: RepoRef = { owner: "acme", repo: "app" };

function configWith(requireMaintainerForTestFlight: boolean): BridgeConfig {
  return {
    xcodeCloud: {
      buildWorkflowId: "build-workflow",
      testflightWorkflowId: "testflight-workflow",
      defaultBranch: "main"
    },
    agents: {
      default: "codex",
      codex: { command: "/codex", mention: "@codex", enabled: true },
      claude: { command: "/claude", mention: "@claude", enabled: true },
      jules: { command: "/jules", mention: "@jules", enabled: false }
    },
    permissions: {
      requireMaintainerForTestFlight
    }
  };
}

function octokitWithPermission(permission: string): GitHubClient {
  return {
    repos: {
      getCollaboratorPermissionLevel: vi.fn().mockResolvedValue({ data: { permission } })
    }
  } as unknown as GitHubClient;
}

describe("hasMaintainerPermission", () => {
  it("accepts admin and maintain", () => {
    expect(hasMaintainerPermission("admin")).toBe(true);
    expect(hasMaintainerPermission("maintain")).toBe(true);
  });

  it("rejects lower permission levels", () => {
    expect(hasMaintainerPermission("write")).toBe(false);
    expect(hasMaintainerPermission("read")).toBe(false);
    expect(hasMaintainerPermission("none")).toBe(false);
  });
});

describe("assertCanStartTestFlight", () => {
  it("skips the check when maintainer permission is not required", async () => {
    const octokit = octokitWithPermission("read");

    await expect(
      assertCanStartTestFlight({ config: configWith(false), octokit, repo, username: "octocat" })
    ).resolves.toBeUndefined();

    expect(octokit.repos.getCollaboratorPermissionLevel).not.toHaveBeenCalled();
  });

  it("allows a maintainer", async () => {
    await expect(
      assertCanStartTestFlight({
        config: configWith(true),
        octokit: octokitWithPermission("maintain"),
        repo,
        username: "octocat"
      })
    ).resolves.toBeUndefined();
  });

  it("rejects a non-maintainer", async () => {
    await expect(
      assertCanStartTestFlight({
        config: configWith(true),
        octokit: octokitWithPermission("write"),
        repo,
        username: "octocat"
      })
    ).rejects.toThrow(PermissionError);
  });

  it("fails closed when the permission lookup throws", async () => {
    const octokit = {
      repos: {
        getCollaboratorPermissionLevel: vi.fn().mockRejectedValue(new Error("404"))
      }
    } as unknown as GitHubClient;

    await expect(
      assertCanStartTestFlight({ config: configWith(true), octokit, repo, username: "ghost" })
    ).rejects.toThrow("Unable to verify GitHub permission");
  });
});
