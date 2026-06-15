import type { CiBuildRun } from "./appstoreconnect.js";

export const DEFAULT_STATUS_LIMIT = 5;
export const MAX_STATUS_LIMIT = 20;

export function formatStartedBuildComment(
  kind: "build" | "TestFlight",
  runResult: CiBuildRun,
  workflowId: string
): string {
  const lines = [`Xcode Cloud ${kind} workflow started.`, "", `Build run: ${runResult.id}`];

  if (runResult.number !== undefined) {
    lines.push(`Number: ${runResult.number}`);
  }

  lines.push(`Workflow: ${runResult.workflowId ?? workflowId}`);

  if (runResult.status) {
    lines.push(`Status: ${runResult.status}`);
  }

  if (runResult.result) {
    lines.push(`Result: ${runResult.result}`);
  }

  if (runResult.webUrl) {
    lines.push(`Details: ${runResult.webUrl}`);
  }

  return lines.join("\n");
}

export function formatStatusComment(runs: CiBuildRun[]): string {
  if (runs.length === 0) {
    return "No recent Xcode Cloud build runs were found.";
  }

  const lines = ["Recent Xcode Cloud build runs:", ""];

  for (const run of runs) {
    const status = run.status ?? "unknown";
    const result = run.result ? `, result: ${run.result}` : "";
    const workflow = run.workflowId ? `, workflow: ${run.workflowId}` : "";
    const created = run.createdDate ? `, created: ${run.createdDate}` : "";
    const details = run.webUrl ? `, details: ${run.webUrl}` : "";
    lines.push(`- ${run.id}: ${status}${result}${workflow}${created}${details}`);
  }

  return lines.join("\n");
}

export function parseStatusLimit(value: string): number {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_STATUS_LIMIT;
  }

  return Math.min(parsed, MAX_STATUS_LIMIT);
}
