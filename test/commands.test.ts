import { describe, expect, it } from "vitest";
import { parseCommand } from "../src/commands.js";

describe("parseCommand", () => {
  it("parses /implement as a default agent command", () => {
    expect(parseCommand("/implement")).toEqual({
      type: "agent",
      command: "/implement",
      agentName: null,
      sourceLine: "/implement"
    });
  });

  it("parses explicit agent commands", () => {
    expect(parseCommand("  /codex  ")).toMatchObject({
      type: "agent",
      command: "/codex",
      agentName: "codex"
    });

    expect(parseCommand("/claude")).toMatchObject({
      type: "agent",
      command: "/claude",
      agentName: "claude"
    });

    expect(parseCommand("/jules")).toMatchObject({
      type: "agent",
      command: "/jules",
      agentName: "jules"
    });
  });

  it("parses xcode commands", () => {
    expect(parseCommand("/xcode build")).toMatchObject({
      type: "xcode",
      command: "/xcode build",
      action: "build"
    });

    expect(parseCommand("/xcode testflight")).toMatchObject({
      type: "xcode",
      command: "/xcode testflight",
      action: "testflight"
    });

    expect(parseCommand("/xcode status")).toMatchObject({
      type: "xcode",
      command: "/xcode status",
      action: "status"
    });
  });

  it("uses the first non-empty line", () => {
    expect(parseCommand("\n\n/xcode status\nextra text")).toMatchObject({
      type: "xcode",
      action: "status"
    });
  });

  it("rejects unsupported commands and extra tokens", () => {
    expect(parseCommand("/xcode deploy")).toBeNull();
    expect(parseCommand("/xcode build && rm -rf .")).toBeNull();
    expect(parseCommand("/codex now")).toBeNull();
    expect(parseCommand("hello")).toBeNull();
  });
});

