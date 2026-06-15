import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getInput, loadActionContext, setFailed } from "../src/actionRuntime.js";

describe("getInput", () => {
  it("reads the GitHub Actions INPUT_ environment variable", () => {
    const env = { INPUT_CONFIG_PATH: "custom.yml" };
    expect(getInput("config-path", ".agent-xcode.yml", env)).toBe("custom.yml");
  });

  it("falls back to the default when the input is unset", () => {
    expect(getInput("status-limit", "5", {})).toBe("5");
  });
});

describe("loadActionContext", () => {
  it("parses the event payload and repository owner/repo", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "agent-xcode-bridge-runtime-"));
    const eventPath = path.join(dir, "event.json");
    await writeFile(
      eventPath,
      JSON.stringify({ comment: { body: "/xcode status", user: { login: "octocat" } }, issue: { number: 7 } }),
      "utf8"
    );

    const context = await loadActionContext({
      GITHUB_EVENT_PATH: eventPath,
      GITHUB_REPOSITORY: "acme/app"
    });

    expect(context.repo).toEqual({ owner: "acme", repo: "app" });
    expect(context.event.comment?.body).toBe("/xcode status");
    expect(context.event.issue?.number).toBe(7);
  });

  it("rejects a malformed GITHUB_REPOSITORY value", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "agent-xcode-bridge-runtime-"));
    const eventPath = path.join(dir, "event.json");
    await writeFile(eventPath, "{}", "utf8");

    await expect(
      loadActionContext({ GITHUB_EVENT_PATH: eventPath, GITHUB_REPOSITORY: "no-slash" })
    ).rejects.toThrow("owner/repo");
  });

  it("fails closed when required environment variables are missing", async () => {
    await expect(loadActionContext({})).rejects.toThrow("Missing required environment variable");
  });
});

describe("setFailed", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = 0;
  });

  it("writes an escaped workflow error command and sets a failing exit code", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    setFailed("boom\nsecond line");

    expect(errorSpy).toHaveBeenCalledWith("::error::boom%0Asecond line");
    expect(process.exitCode).toBe(1);
  });
});
