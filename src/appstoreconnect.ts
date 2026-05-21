import { SignJWT, importPKCS8 } from "jose";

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
  branch: string;
}

export interface ListBuildRunsInput {
  limit: number;
}

export interface CiBuildRun {
  id: string;
  workflowId?: string;
  branch?: string;
  status?: string;
  result?: string;
  webUrl?: string;
  createdDate?: string;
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
  const keyId = requiredEnv(env, "ASC_KEY_ID");
  const issuerId = requiredEnv(env, "ASC_ISSUER_ID");
  const privateKey = normalizePrivateKey(requiredEnv(env, "ASC_PRIVATE_KEY"));

  return {
    keyId,
    issuerId,
    privateKey
  };
}

export async function createAppStoreConnectJwt(
  credentials: AppStoreConnectCredentials,
  now = Math.floor(Date.now() / 1000)
): Promise<string> {
  const key = await importPKCS8(credentials.privateKey, "ES256");

  return new SignJWT({})
    .setProtectedHeader({
      alg: "ES256",
      kid: credentials.keyId,
      typ: "JWT"
    })
    .setIssuer(credentials.issuerId)
    .setAudience(APP_STORE_CONNECT_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + TOKEN_TTL_SECONDS)
    .sign(key);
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
        relationships: {
          workflow: {
            data: {
              type: "ciWorkflows",
              id: input.workflowId
            }
          }
          // TODO: Confirm the exact App Store Connect relationship required for
          // selecting a source branch or tag. The public ciBuildRuns API models
          // branch references as App Store Connect resources, not arbitrary shell
          // values, so this client must not pass user-controlled commands here.
        }
      }
    };

    const data = await this.requestJson<Record<string, unknown>>("/v1/ciBuildRuns", {
      method: "POST",
      body: JSON.stringify(body)
    });

    return normalizeBuildRun(data);
  }

  async listBuildRuns(input: ListBuildRunsInput): Promise<CiBuildRun[]> {
    const limit = Math.max(1, Math.min(input.limit, 20));
    const data = await this.requestJson<{ data?: unknown[] }>(`/v1/ciBuildRuns?limit=${limit}`, {
      method: "GET"
    });

    return Array.isArray(data.data) ? data.data.map((run) => normalizeBuildRun({ data: run })) : [];
  }

  async getBuildRun(id: string): Promise<CiBuildRun> {
    const data = await this.requestJson<Record<string, unknown>>(`/v1/ciBuildRuns/${encodeURIComponent(id)}`, {
      method: "GET"
    });

    return normalizeBuildRun(data);
  }

  private async requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const token = await createAppStoreConnectJwt(this.credentials);
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        accept: "application/json",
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
      branch: input.branch,
      status: "QUEUED",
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

function normalizeBuildRun(payload: Record<string, unknown>): CiBuildRun {
  const data = isRecord(payload.data) ? payload.data : payload;
  const attributes = isRecord(data.attributes) ? data.attributes : {};
  const links = isRecord(data.links) ? data.links : {};

  return {
    id: typeof data.id === "string" ? data.id : "unknown",
    status: optionalString(attributes.executionProgress) ?? optionalString(attributes.status),
    result: optionalString(attributes.completionStatus) ?? optionalString(attributes.result),
    webUrl: optionalString(links.self),
    createdDate: optionalString(attributes.createdDate)
  };
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

