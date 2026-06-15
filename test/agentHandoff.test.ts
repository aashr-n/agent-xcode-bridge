import { describe, expect, it } from "vitest";
import { AgentHandoffError, buildAgentHandoffComment, selectAgentForCommand } from "../src/agentHandoff.js";
import type { ParsedCommand, SupportedAgentName } from "../src/commands.js";
import type { BridgeConfig } from "../src/config.js";

const config: BridgeConfig = {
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
    requireMaintainerForTestFlight: true
  }
};

function agentCommand(agentName: SupportedAgentName | null): ParsedCommand {
  return {
    type: "agent",
    command: agentName ? `/${agentName}` : "/implement",
    agentName,
    sourceLine: agentName ? `/${agentName}` : "/implement"
  };
}

describe("selectAgentForCommand", () => {
  it("falls back to the configured default agent for /implement", () => {
    const selection = selectAgentForCommand(agentCommand(null), config);

    expect(selection.name).toBe("codex");
    expect(selection.config.mention).toBe("@codex");
  });

  it("selects an explicit agent by name", () => {
    const selection = selectAgentForCommand(agentCommand("claude"), config);

    expect(selection.name).toBe("claude");
    expect(selection.config.mention).toBe("@claude");
  });

  it("rejects a disabled agent", () => {
    expect(() => selectAgentForCommand(agentCommand("jules"), config)).toThrow(AgentHandoffError);
    expect(() => selectAgentForCommand(agentCommand("jules"), config)).toThrow(
      'Agent "jules" is disabled in .agent-xcode.yml.'
    );
  });

  it("rejects non-agent commands", () => {
    const xcodeCommand: ParsedCommand = {
      type: "xcode",
      command: "/xcode build",
      action: "build",
      sourceLine: "/xcode build"
    };

    expect(() => selectAgentForCommand(xcodeCommand, config)).toThrow(AgentHandoffError);
  });
});

describe("buildAgentHandoffComment", () => {
  it("mentions the agent and includes the issue title and body", () => {
    const comment = buildAgentHandoffComment({
      agent: { name: "codex", config: config.agents.codex },
      issueTitle: "Make the start button pink",
      issueBody: "Use the brand pink token."
    });

    expect(comment).toContain("@codex");
    expect(comment).toContain("Make the start button pink");
    expect(comment).toContain("Use the brand pink token.");
    expect(comment).toContain("Open a PR.");
  });

  it("falls back to a placeholder when the issue body is empty", () => {
    const comment = buildAgentHandoffComment({
      agent: { name: "claude", config: config.agents.claude },
      issueTitle: "Title only",
      issueBody: "   "
    });

    expect(comment).toContain("_No issue body provided._");
  });
});
