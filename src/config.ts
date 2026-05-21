import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import type { SupportedAgentName } from "./commands.js";

export interface AgentConfig {
  command: string;
  mention: string;
  enabled: boolean;
}

export interface BridgeConfig {
  xcodeCloud: {
    buildWorkflowId: string;
    testflightWorkflowId: string;
    defaultBranch: string;
  };
  agents: {
    default: SupportedAgentName;
  } & Record<SupportedAgentName, AgentConfig>;
  permissions: {
    requireMaintainerForTestFlight: boolean;
  };
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export async function loadConfig(configPath = ".agent-xcode.yml", cwd = process.cwd()): Promise<BridgeConfig> {
  const absolutePath = path.isAbsolute(configPath) ? configPath : path.join(cwd, configPath);
  let contents: string;

  try {
    contents = await readFile(absolutePath, "utf8");
  } catch {
    throw new ConfigError(`Configuration file not found at ${configPath}.`);
  }

  let parsed: unknown;

  try {
    parsed = parseYaml(contents);
  } catch {
    throw new ConfigError(`Configuration file at ${configPath} is not valid YAML.`);
  }

  return validateConfig(parsed);
}

export function validateConfig(value: unknown): BridgeConfig {
  if (!isRecord(value)) {
    throw new ConfigError("Configuration must be a YAML object.");
  }

  const xcodeCloud = value.xcodeCloud;
  if (!isRecord(xcodeCloud)) {
    throw new ConfigError("Configuration must include xcodeCloud.");
  }

  const buildWorkflowId = requiredString(xcodeCloud.buildWorkflowId, "xcodeCloud.buildWorkflowId");
  const testflightWorkflowId = requiredString(xcodeCloud.testflightWorkflowId, "xcodeCloud.testflightWorkflowId");
  const defaultBranch = requiredString(xcodeCloud.defaultBranch, "xcodeCloud.defaultBranch");

  const agents = value.agents;
  if (!isRecord(agents)) {
    throw new ConfigError("Configuration must include agents.");
  }

  const defaultAgent = requiredString(agents.default, "agents.default");
  if (!isSupportedAgentName(defaultAgent)) {
    throw new ConfigError("agents.default must be one of: codex, claude, jules.");
  }

  const codex = validateAgentConfig(agents.codex, "agents.codex");
  const claude = validateAgentConfig(agents.claude, "agents.claude");
  const jules = validateAgentConfig(agents.jules, "agents.jules");

  const validatedAgents = {
    default: defaultAgent,
    codex,
    claude,
    jules
  };

  if (!validatedAgents[defaultAgent].enabled) {
    throw new ConfigError(`Default agent "${defaultAgent}" must be enabled.`);
  }

  const permissions = isRecord(value.permissions) ? value.permissions : {};
  const requireMaintainerForTestFlight = optionalBoolean(
    permissions.requireMaintainerForTestFlight,
    "permissions.requireMaintainerForTestFlight",
    true
  );

  return {
    xcodeCloud: {
      buildWorkflowId,
      testflightWorkflowId,
      defaultBranch
    },
    agents: validatedAgents,
    permissions: {
      requireMaintainerForTestFlight
    }
  };
}

function validateAgentConfig(value: unknown, pathName: string): AgentConfig {
  if (!isRecord(value)) {
    throw new ConfigError(`Configuration must include ${pathName}.`);
  }

  return {
    command: requiredString(value.command, `${pathName}.command`),
    mention: requiredMention(value.mention, `${pathName}.mention`),
    enabled: requiredBoolean(value.enabled, `${pathName}.enabled`)
  };
}

function requiredString(value: unknown, pathName: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ConfigError(`${pathName} must be a non-empty string.`);
  }

  return value.trim();
}

function requiredMention(value: unknown, pathName: string): string {
  const mention = requiredString(value, pathName);

  if (!mention.startsWith("@")) {
    throw new ConfigError(`${pathName} must be a GitHub mention that starts with @.`);
  }

  return mention;
}

function requiredBoolean(value: unknown, pathName: string): boolean {
  if (typeof value !== "boolean") {
    throw new ConfigError(`${pathName} must be a boolean.`);
  }

  return value;
}

function optionalBoolean(value: unknown, pathName: string, defaultValue: boolean): boolean {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== "boolean") {
    throw new ConfigError(`${pathName} must be a boolean.`);
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSupportedAgentName(value: string): value is SupportedAgentName {
  return value === "codex" || value === "claude" || value === "jules";
}

