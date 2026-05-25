import { generateKeyPairSync, verify } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AppStoreConnectApiClient,
  AppStoreConnectApiError,
  AppStoreConnectEnvError,
  createAppStoreConnectJwt,
  getAppStoreConnectCredentialsFromEnv
} from "../src/appstoreconnect.js";

function decodeBase64UrlJson(segment: string): Record<string, unknown> {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return JSON.parse(Buffer.from(`${normalized}${padding}`, "base64").toString("utf8")) as Record<string, unknown>;
}

describe("createAppStoreConnectJwt", () => {
  it("creates an ES256 JWT with expected header and payload", async () => {
    const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const credentials = {
      keyId: "KEY123",
      issuerId: "ISSUER456",
      privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString()
    };

    const token = await createAppStoreConnectJwt(credentials, 1_700_000_000);
    const [headerSegment, payloadSegment, signatureSegment] = token.split(".");

    expect(headerSegment).toBeTruthy();
    expect(payloadSegment).toBeTruthy();
    expect(signatureSegment).toBeTruthy();

    expect(decodeBase64UrlJson(headerSegment)).toEqual({
      alg: "ES256",
      kid: "KEY123",
      typ: "JWT"
    });

    expect(decodeBase64UrlJson(payloadSegment)).toEqual({
      iss: "ISSUER456",
      aud: "appstoreconnect-v1",
      iat: 1_700_000_000,
      exp: 1_700_001_200
    });

    const signature = Buffer.from(signatureSegment.replace(/-/g, "+").replace(/_/g, "/"), "base64");
    const isValid = verify(
      "sha256",
      Buffer.from(`${headerSegment}.${payloadSegment}`),
      { key: publicKey, dsaEncoding: "ieee-p1363" },
      signature
    );

    expect(isValid).toBe(true);
  });
});

describe("getAppStoreConnectCredentialsFromEnv", () => {
  it("normalizes escaped newlines in ASC_PRIVATE_KEY", () => {
    const credentials = getAppStoreConnectCredentialsFromEnv({
      ASC_KEY_ID: "key-id",
      ASC_ISSUER_ID: "issuer-id",
      ASC_PRIVATE_KEY: "-----BEGIN KEY-----\\nline2\\n-----END KEY-----"
    });

    expect(credentials.privateKey).toContain("\nline2\n");
  });

  it("throws for missing required environment variables", () => {
    expect(() => getAppStoreConnectCredentialsFromEnv({})).toThrow(AppStoreConnectEnvError);
  });
});

describe("AppStoreConnectApiClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends start-build request with Apple workflow relationship and normalizes response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          id: "run-1",
          attributes: {
            executionProgress: "RUNNING",
            completionStatus: null,
            createdDate: "2026-05-21T10:00:00Z",
            sourceCommit: { commitSha: "abc123", message: "Build" }
          },
          relationships: {
            workflow: { data: { id: "wf-1" } }
          },
          links: { self: "https://appstoreconnect.apple.com/ci/runs/run-1" }
        }
      })
    });
    vi.stubGlobal("fetch", fetchMock);

    const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const client = new AppStoreConnectApiClient({
      keyId: "kid",
      issuerId: "iss",
      privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString()
    }, "https://api.example.test");

    const result = await client.startBuildRun({ workflowId: "wf-1" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.example.test/v1/ciBuildRuns");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({
      accept: "application/json",
      "content-type": "application/json"
    });
    expect((init.headers as Record<string, string>).authorization).toMatch(/^Bearer\s.+/);
    expect(JSON.parse(String(init.body))).toEqual({
      data: {
        type: "ciBuildRuns",
        attributes: {},
        relationships: {
          workflow: {
            data: {
              type: "ciWorkflows",
              id: "wf-1"
            }
          }
        }
      }
    });

    expect(result).toMatchObject({
      id: "run-1",
      workflowId: "wf-1",
      status: "RUNNING",
      createdDate: "2026-05-21T10:00:00Z",
      sourceCommitSha: "abc123",
      sourceCommitMessage: "Build"
    });
  });

  it("throws API error when App Store Connect response is not ok", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403
      })
    );

    const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const client = new AppStoreConnectApiClient({
      keyId: "kid",
      issuerId: "iss",
      privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString()
    }, "https://api.example.test");

    await expect(client.listBuildRuns({ limit: 1 })).rejects.toThrow(AppStoreConnectApiError);
  });
});
