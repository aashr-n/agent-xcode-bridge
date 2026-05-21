export const SUPPORTED_AGENT_NAMES = ["codex", "claude", "jules"] as const;
export type SupportedAgentName = (typeof SUPPORTED_AGENT_NAMES)[number];

export const SUPPORTED_XCODE_ACTIONS = ["build", "testflight", "status"] as const;
export type XcodeAction = (typeof SUPPORTED_XCODE_ACTIONS)[number];

export type AgentCommandName = "/implement" | `/${SupportedAgentName}`;
export type XcodeCommandName = `/xcode ${XcodeAction}`;

export type ParsedCommand =
  | {
      type: "agent";
      command: AgentCommandName;
      agentName: SupportedAgentName | null;
      sourceLine: string;
    }
  | {
      type: "xcode";
      command: XcodeCommandName;
      action: XcodeAction;
      sourceLine: string;
    };

const AGENT_COMMAND_TO_NAME: Record<`/${SupportedAgentName}`, SupportedAgentName> = {
  "/codex": "codex",
  "/claude": "claude",
  "/jules": "jules"
};

function firstNonEmptyLine(body: string): string | null {
  return body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0) ?? null;
}

export function parseCommand(body: string): ParsedCommand | null {
  const line = firstNonEmptyLine(body);

  if (!line) {
    return null;
  }

  const tokens = line.toLowerCase().split(/\s+/);

  if (tokens.length === 1 && tokens[0] === "/implement") {
    return {
      type: "agent",
      command: "/implement",
      agentName: null,
      sourceLine: line
    };
  }

  if (tokens.length === 1 && isSupportedAgentCommand(tokens[0])) {
    return {
      type: "agent",
      command: tokens[0],
      agentName: AGENT_COMMAND_TO_NAME[tokens[0]],
      sourceLine: line
    };
  }

  if (tokens.length === 2 && tokens[0] === "/xcode" && isSupportedXcodeAction(tokens[1])) {
    return {
      type: "xcode",
      command: `/xcode ${tokens[1]}`,
      action: tokens[1],
      sourceLine: line
    };
  }

  return null;
}

function isSupportedAgentCommand(command: string): command is `/${SupportedAgentName}` {
  return Object.prototype.hasOwnProperty.call(AGENT_COMMAND_TO_NAME, command);
}

function isSupportedXcodeAction(action: string): action is XcodeAction {
  return SUPPORTED_XCODE_ACTIONS.includes(action as XcodeAction);
}

