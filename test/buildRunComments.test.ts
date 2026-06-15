import { describe, expect, it } from "vitest";
import type { CiBuildRun } from "../src/appstoreconnect.js";
import {
  DEFAULT_STATUS_LIMIT,
  MAX_STATUS_LIMIT,
  formatStartedBuildComment,
  formatStatusComment,
  parseStatusLimit
} from "../src/buildRunComments.js";

describe("formatStartedBuildComment", () => {
  it("includes optional fields when present", () => {
    const run: CiBuildRun = {
      id: "run-1",
      number: 42,
      workflowId: "wf-1",
      status: "RUNNING",
      result: "SUCCEEDED",
      webUrl: "https://appstoreconnect.apple.com/ci/runs/run-1"
    };

    const comment = formatStartedBuildComment("build", run, "fallback-wf");

    expect(comment).toContain("Xcode Cloud build workflow started.");
    expect(comment).toContain("Build run: run-1");
    expect(comment).toContain("Number: 42");
    expect(comment).toContain("Workflow: wf-1");
    expect(comment).toContain("Status: RUNNING");
    expect(comment).toContain("Result: SUCCEEDED");
    expect(comment).toContain("Details: https://appstoreconnect.apple.com/ci/runs/run-1");
  });

  it("omits optional fields and falls back to the requested workflow id", () => {
    const comment = formatStartedBuildComment("TestFlight", { id: "run-2" }, "fallback-wf");

    expect(comment).toContain("Xcode Cloud TestFlight workflow started.");
    expect(comment).toContain("Workflow: fallback-wf");
    expect(comment).not.toContain("Number:");
    expect(comment).not.toContain("Status:");
    expect(comment).not.toContain("Result:");
    expect(comment).not.toContain("Details:");
  });
});

describe("formatStatusComment", () => {
  it("reports when there are no runs", () => {
    expect(formatStatusComment([])).toBe("No recent Xcode Cloud build runs were found.");
  });

  it("lists runs with available metadata", () => {
    const runs: CiBuildRun[] = [
      { id: "run-1", status: "COMPLETE", result: "SUCCEEDED", workflowId: "wf-1", createdDate: "2026-05-21T10:00:00Z" },
      { id: "run-2" }
    ];

    const comment = formatStatusComment(runs);

    expect(comment).toContain("Recent Xcode Cloud build runs:");
    expect(comment).toContain("- run-1: COMPLETE, result: SUCCEEDED, workflow: wf-1, created: 2026-05-21T10:00:00Z");
    expect(comment).toContain("- run-2: unknown");
  });
});

describe("parseStatusLimit", () => {
  it("parses valid limits", () => {
    expect(parseStatusLimit("3")).toBe(3);
  });

  it("clamps to the maximum", () => {
    expect(parseStatusLimit("100")).toBe(MAX_STATUS_LIMIT);
  });

  it("falls back to the default for invalid or non-positive values", () => {
    expect(parseStatusLimit("not-a-number")).toBe(DEFAULT_STATUS_LIMIT);
    expect(parseStatusLimit("0")).toBe(DEFAULT_STATUS_LIMIT);
    expect(parseStatusLimit("-4")).toBe(DEFAULT_STATUS_LIMIT);
  });
});
