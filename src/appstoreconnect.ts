import { createPrivateKey, sign } from "node:crypto";

const APP_STORE_CONNECT_API_BASE_URL = "https://api.appstoreconnect.apple.com";
const APP_STORE_CONNECT_AUDIENCE = "appstoreconnect-v1";
const TOKEN_TTL_SECONDS = 20 * 60;

export interface AppStoreConnectCredentials {
  keyId: string;
  issuerId: string;
  privateKey: string;
}

export interface StartBuildRunInput {
  workflowId: string;
}

export interface ListBuildRunsInput {
  limit: number;
}

export interface CiBuildRun {
  id: string;
  number?: number;
  workflowId?: string;
  status?: string;
  result?: string;
  startReason?: string;
  createdDate?: string;
  startedDate?: string;
  finishedDate?: string;
  sourceCommitSha?: string;
  sourceCommitMessage?: string;
  webUrl?: string;
}

export interface AppStoreConnectClient {
  startBuildRun(input: StartBuildRunInput): Promise<CiBuildRun>;
  listBuildRuns(input: ListBuildRunsInput): Promise<CiBuildRun[]>;
  getBuildRun(id: string): Promise<CiBuildRun>;
}

export class AppStoreConnectEnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppStoreConnectEnvError";
  }
}

export class AppStoreConnectApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppStoreConnectApiError";
  }
}

export function getAppStoreConnectCredentialsFromEnv(
  env: NodeJS.ProcessEnv = process.env
): AppStoreConnectCredentials {
  return {
    keyId: requiredEnv(env, "ASC_KEY_ID"),
    issuerId: requiredEnv(env, "ASC_ISSUER_ID"),
    privateKey: normalizePrivateKey(requiredEnv(env, "ASC_PRIVATE_KEY"))
  };
}

export async function createAppStoreConnectJwt(
  credentials: AppStoreConnectCredentials,
  now = Math.floor(Date.now() / 1000)
): Promise<string> {
  const header = {
    alg: "ES256",
    kid: credentials.keyId,
    typ: "JWT"
  };
  const payload = {
    iss: credentials.issuerId,
    aud: APP_STORE_CONNECT_AUDIENCE,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS
  };
  const signingInput = `${base64UrlJson(header)}.${base64UrlJson(payload)}`;
  const privateKey = createPrivateKey(credentials.privateKey);
  const signature = sign("sha256", Buffer.from(signingInput), {
    key: privateKey,
    dsaEncoding: "ieee-p1363"
  });

  return `${signingInput}.${base64Url(signature)}`;
}

export class AppStoreConnectApiClient implements AppStoreConnectClient {
  constructor(
    private readonly credentials: AppStoreConnectCredentials,
    private readonly baseUrl = APP_STORE_CONNECT_API_BASE_URL
  ) {}

  async startBuildRun(input: StartBuildRunInput): Promise<CiBuildRun> {
    const body = {
      data: {
        type: "ciBuildRuns",
        attributes: {},
        relationships: {
          workflow: {
            data: {
              type: "ciWorkflows",
              id: input.workflowId
            }
          }
        }
      }
    };

    const response = await this.requestJson<BuildRunResponse>("/v1/ciBuildRuns", {
      method: "POST",
      body: JSON.stringify(body)
    });

    return normalizeBuildRun(response.data);
  }

  async listBuildRuns(input: ListBuildRunsInput): Promise<CiBuildRun[]> {
    const limit = Math.max(1, Math.min(input.limit, 20));
    const params = new URLSearchParams({
      limit: String(limit),
      include: "workflow"
    });
    const response = await this.requestJson<BuildRunsResponse>(`/v1/ciBuildRuns?${params.toString()}`, {
      method: "GET"
    });

    return response.data.map((run) => normalizeBuildRun(run));
  }

  async getBuildRun(id: string): Promise<CiBuildRun> {
    const params = new URLSearchParams({
      include: "workflow"
    });
    const response = await this.requestJson<BuildRunResponse>(
      `/v1/ciBuildRuns/${encodeURIComponent(id)}?${params.toString()}`,
      {
        method: "GET"
      }
    );

    return normalizeBuildRun(response.data);
  }

  private async requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const token = await createAppStoreConnectJwt(this.credentials);
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/json",
        "content-type": "application/json",
        ...init.headers
      }
    });

    if (!response.ok) {
      throw new AppStoreConnectApiError(`App Store Connect API request failed with status ${response.status}.`);
    }

    return (await response.json()) as T;
  }
}

export class MockAppStoreConnectClient implements AppStoreConnectClient {
  private readonly runs: CiBuildRun[] = [];

  async startBuildRun(input: StartBuildRunInput): Promise<CiBuildRun> {
    const run: CiBuildRun = {
      id: `mock-${this.runs.length + 1}`,
      workflowId: input.workflowId,
      status: "PENDING",
      startReason: "MANUAL",
      createdDate: new Date().toISOString()
    };

    this.runs.unshift(run);
    return run;
  }

  async listBuildRuns(input: ListBuildRunsInput): Promise<CiBuildRun[]> {
    return this.runs.slice(0, input.limit);
  }

  async getBuildRun(id: string): Promise<CiBuildRun> {
    const run = this.runs.find((candidate) => candidate.id === id);

    if (!run) {
      throw new AppStoreConnectApiError(`Build run ${id} was not found.`);
    }

    return run;
  }
}

interface BuildRunResource {
  id?: string;
  attributes?: {
    number?: number;
    createdDate?: string;
    startedDate?: string | null;
    finishedDate?: string | null;
    executionProgress?: string | null;
    completionStatus?: string | null;
    startReason?: string | null;
    sourceCommit?: {
      commitSha?: string;
      message?: string;
    } | null;
  };
  relationships?: {
    workflow?: {
      data?: {
        id?: string;
      } | null;
    };
  };
  links?: {
    self?: string;
  };
}

interface BuildRunResponse {
  data: BuildRunResource;
}

interface BuildRunsResponse {
  data: BuildRunResource[];
}

function normalizeBuildRun(run: BuildRunResource): CiBuildRun {
  const attributes = run.attributes ?? {};

  return {
    id: run.id ?? "unknown",
    number: attributes.number,
    workflowId: run.relationships?.workflow?.data?.id,
    status: optionalString(attributes.executionProgress),
    result: optionalString(attributes.completionStatus),
    startReason: optionalString(attributes.startReason),
    createdDate: optionalString(attributes.createdDate),
    startedDate: optionalString(attributes.startedDate),
    finishedDate: optionalString(attributes.finishedDate),
    sourceCommitSha: optionalString(attributes.sourceCommit?.commitSha),
    sourceCommitMessage: optionalString(attributes.sourceCommit?.message),
    webUrl: optionalString(run.links?.self)
  };
}

function requiredEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];

  if (!value || value.trim().length === 0) {
    throw new AppStoreConnectEnvError(`Missing required environment variable: ${name}.`);
  }

  return value.trim();
}

function normalizePrivateKey(value: string): string {
  return value.includes("\\n") ? value.replace(/\\n/g, "\n") : value;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function base64UrlJson(value: unknown): string {
  return base64Url(Buffer.from(JSON.stringify(value)));
}

function base64Url(value: Buffer): string {
  return value
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}
