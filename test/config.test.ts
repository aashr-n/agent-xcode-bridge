import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig, validateConfig } from "../src/config.js";

const validConfig = {
  xcodeCloud: {
    buildWorkflowId: "build-workflow",
    testflightWorkflowId: "testflight-workflow",
    defaultBranch: "main"
  },
  agents: {
    default: "codex",
    codex: {
      command: "/codex",
      mention: "@codex",
      enabled: true
    },
    claude: {
      command: "/claude",
      mention: "@claude",
      enabled: true
    },
    jules: {
      command: "/jules",
      mention: "@jules",
      enabled: false
    }
  },
  permissions: {
    requireMaintainerForTestFlight: true
  }
};

describe("validateConfig", () => {
  it("validates a complete config", () => {
    expect(validateConfig(validConfig)).toMatchObject({
      xcodeCloud: {
        buildWorkflowId: "build-workflow",
        testflightWorkflowId: "testflight-workflow",
        defaultBranch: "main"
      },
      agents: {
        default: "codex",
        codex: {
          mention: "@codex",
          enabled: true
        }
      },
      permissions: {
        requireMaintainerForTestFlight: true
      }
    });
  });

  it("defaults TestFlight maintainer permission to true", () => {
    const config = structuredClone(validConfig);
    delete (config as Partial<typeof validConfig>).permissions;

    expect(validateConfig(config).permissions.requireMaintainerForTestFlight).toBe(true);
  });

  it("rejects a missing xcodeCloud section", () => {
    const config = structuredClone(validConfig);
    delete (config as Partial<typeof validConfig>).xcodeCloud;

    expect(() => validateConfig(config)).toThrow(ConfigError);
  });

  it("rejects a disabled default agent", () => {
    const config = structuredClone(validConfig);
    config.agents.codex.enabled = false;

    expect(() => validateConfig(config)).toThrow('Default agent "codex" must be enabled.');
  });

  it("rejects a mention that is not a GitHub mention", () => {
    const config = structuredClone(validConfig);
    config.agents.codex.mention = "codex";

    expect(() => validateConfig(config)).toThrow("agents.codex.mention must be a GitHub mention");
  });
});

describe("loadConfig", () => {
  it("loads YAML config from disk", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "agent-xcode-bridge-"));
    await writeFile(
      path.join(dir, ".agent-xcode.yml"),
      `
xcodeCloud:
  buildWorkflowId: build-workflow
  testflightWorkflowId: testflight-workflow
  defaultBranch: main
agents:
  default: codex
  codex:
    command: /codex
    mention: "@codex"
    enabled: true
  claude:
    command: /claude
    mention: "@claude"
    enabled: true
  jules:
    command: /jules
    mention: "@jules"
    enabled: false
permissions:
  requireMaintainerForTestFlight: true
`,
      "utf8"
    );

    await expect(loadConfig(".agent-xcode.yml", dir)).resolves.toMatchObject({
      xcodeCloud: {
        buildWorkflowId: "build-workflow"
      }
    });
  });

  it("fails closed when config is missing", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "agent-xcode-bridge-"));

    await expect(loadConfig(".agent-xcode.yml", dir)).rejects.toThrow(ConfigError);
  });
});

