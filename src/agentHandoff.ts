import type { ParsedCommand, SupportedAgentName } from "./commands.js";
import type { AgentConfig, BridgeConfig } from "./config.js";

export class AgentHandoffError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgentHandoffError";
  }
}

export interface AgentSelection {
  name: SupportedAgentName;
  config: AgentConfig;
}

export interface AgentHandoffInput {
  agent: AgentSelection;
  issueTitle: string;
  issueBody: string;
}

export function selectAgentForCommand(command: ParsedCommand, config: BridgeConfig): AgentSelection {
  if (command.type !== "agent") {
    throw new AgentHandoffError("Cannot select an agent for a non-agent command.");
  }

  const agentName = command.agentName ?? config.agents.default;
  const agentConfig = config.agents[agentName];

  if (!agentConfig.enabled) {
    throw new AgentHandoffError(`Agent "${agentName}" is disabled in .agent-xcode.yml.`);
  }

  return {
    name: agentName,
    config: agentConfig
  };
}

export function buildAgentHandoffComment(input: AgentHandoffInput): string {
  const body = input.issueBody.trim() || "_No issue body provided._";

  return `${input.agent.config.mention} Please implement this issue as a pull request.

Task:
${input.issueTitle}

${body}

Repository rules:
- Work on a branch, not main.
- Open a PR.
- Keep the change focused.
- Do not edit signing, provisioning, entitlements, bundle IDs, or App Store metadata unless explicitly requested.
- Wait for Xcode Cloud validation before claiming completion.
- If Xcode Cloud fails, inspect the failure and push a fix commit.`;
}

