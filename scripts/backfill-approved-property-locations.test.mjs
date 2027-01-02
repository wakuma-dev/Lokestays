import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const scriptPath = resolve(
  process.cwd(),
  "scripts",
  "backfill-approved-property-locations.mjs",
);
const servers = [];

async function runScript(handler, args = [], options = {}) {
  const requestsByPath = new Map();
  const propertyRequests = [];
  const server = createServer((request, response) => {
    let rawBody = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      rawBody += chunk;
    });
    request.on("end", () => {
      const path = request.url ?? "";
      const count = (requestsByPath.get(path) ?? 0) + 1;
      requestsByPath.set(path, count);
      let body = {};
      try {
        const parsed = JSON.parse(rawBody);
        if (
          typeof parsed === "object" &&
          parsed !== null &&
          !Array.isArray(parsed)
        ) {
          body = Object.fromEntries(Object.entries(parsed));
        }
      } catch {
        response.statusCode = 400;
        response.end();
        return;
      }
      if (path === "/api/location/backfill/property") {
        propertyRequests.push(body);
      }
      const result = handler(path, body, count);
      response.statusCode = result.status;
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(result.payload));
    });
  });
  servers.push(server);

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("The test API server did not bind to a TCP port.");
  }
  const apiUrl = `http://127.0.0.1:${address.port}`;

  const execution = await new Promise((resolve, reject) => {
    const childEnvironment = {
      ...process.env,
      LOCATION_API_URL: apiUrl,
      FIREBASE_ID_TOKEN: "test-only-token",
    };
    if (options.omitToken) {
      delete childEnvironment.FIREBASE_ID_TOKEN;
    }
    const child = spawn(
      process.execPath,
      [scriptPath, ...args],
      {
        env: childEnvironment,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      stderr += chunk;
    });
    child.once("error", reject);
    child.once("close", (exitCode) =>
      resolve({ exitCode, stdout, stderr }),
    );
  });

  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  return {
    ...execution,
    propertyRequests,
    scanRequestCount:
      requestsByPath.get("/api/location/backfill/scan") ?? 0,
  };
}

afterAll(async () => {
  await Promise.all(
    servers.map(
      (server) =>
        new Promise((resolve) => {
          if (!server.listening) {
            resolve();
            return;
          }
          server.close(() => resolve());
        }),
    ),
  );
});

describe("approved location backfill CLI", () => {
  it("retries transient scan errors and continues after a record failure", async () => {
    const result = await runScript((path, body, requestCount) => {
      if (path === "/api/location/backfill/scan") {
        if (requestCount === 1) {
          return { status: 503, payload: { error: "temporary outage" } };
        }
        return {
          status: 200,
          payload: {
            scannedDocuments: 3,
            approvedPropertiesScanned: 3,
            propertyIds: ["property-a", "property-b", "property-c"],
            nextPageToken: null,
            alreadyNormalizedPropertyIds: [],
            propertyValidationIssues: [
              {
                propertyId: "property-a",
                issues: [{ path: "cityId", code: "invalid_type" }],
              },
              {
                propertyId: "property-b",
                issues: [{ path: "country", code: "invalid_type" }],
              },
              {
                propertyId: "property-c",
                issues: [{ path: "countryCode", code: "invalid_value" }],
              },
            ],
            skippedProperties: [],
          },
        };
      }
      if (body.propertyId === "property-a") {
        return { status: 200, payload: { status: "ready" } };
      }
      if (body.propertyId === "property-b") {
        return { status: 422, payload: { error: "invalid location result" } };
      }
      return {
        status: 200,
        payload: { status: "unresolved", reason: "city_boundary_missing" },
      };
    });

    expect(result.exitCode).toBe(1);
    expect(result.scanRequestCount).toBe(2);
    expect(result.propertyRequests).toHaveLength(3);
    expect(result.propertyRequests.map((request) => request.dryRun)).toEqual([
      true,
      true,
      true,
    ]);
    expect(result.stdout).toContain('"ready": 1');
    expect(result.stdout).toContain('"failed": 1');
    expect(result.stdout).toContain('"unresolved": 1');
    expect(result.stdout).toContain('"path": "cityId"');
    expect(result.stdout).not.toContain("test-only-token");
    expect(result.stdout).toContain('"stage":"migration_started"');
    expect(result.stdout).toContain('"stage":"scan_page_received"');
  });

  it("applies explicitly and reports scan-time skipped and already-normalized records", async () => {
    const result = await runScript(
      (path, body) => {
        if (path === "/api/location/backfill/scan") {
          return {
            status: 200,
            payload: {
              scannedDocuments: 3,
              approvedPropertiesScanned: 3,
              propertyIds: ["property-a"],
              nextPageToken: null,
              alreadyNormalizedPropertyIds: ["normalized-property"],
              propertyValidationIssues: [
                {
                  propertyId: "property-a",
                  issues: [{ path: "cityId", code: "invalid_type" }],
                },
              ],
              skippedProperties: [
                {
                  propertyId: "property-b",
                  reason: "invalid_coordinates",
                  validationIssues: [
                    { path: "latitude", code: "too_big" },
                  ],
                },
              ],
            },
          };
        }
        expect(body.dryRun).toBe(false);
        return { status: 200, payload: { status: "updated" } };
      },
      ["--apply"],
    );

    expect(result.exitCode).toBe(0);
    expect(result.propertyRequests).toEqual([
      { propertyId: "property-a", dryRun: false },
    ]);
    expect(result.stdout).toContain('"migrated": 1');
    expect(result.stdout).toContain('"skipped": 2');
  });

  it("reports missing admin authentication before making an API request", async () => {
    const result = await runScript(
      () => ({ status: 500, payload: {} }),
      [],
      { omitToken: true },
    );

    expect(result.exitCode).not.toBe(0);
    expect(result.scanRequestCount).toBe(0);
    expect(result.stdout).toContain('"stage":"configuration_failed"');
    expect(result.stdout).toContain('"errorCode":"missing_required_environment"');
    expect(result.stdout).toContain('"FIREBASE_ID_TOKEN"');
  });
});
