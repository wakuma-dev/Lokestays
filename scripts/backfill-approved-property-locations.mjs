const applyChanges = process.argv.includes("--apply");
const locationApiUrl = process.env.LOCATION_API_URL;
const firebaseIdToken = process.env.FIREBASE_ID_TOKEN;
const MAX_ATTEMPTS = 3;
const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);
const REQUEST_TIMEOUT_MS = 65_000;
const mode = applyChanges ? "APPLY" : "DRY RUN";

function logMigrationEvent(stage, details = {}) {
  console.log(
    JSON.stringify({
      event: "location_backfill_cli",
      stage,
      ...details,
    }),
  );
}

logMigrationEvent("migration_started", {
  mode,
  dryRun: !applyChanges,
});

if (!locationApiUrl || !firebaseIdToken) {
  const missingEnvironment = [
    !locationApiUrl ? "LOCATION_API_URL" : null,
    !firebaseIdToken ? "FIREBASE_ID_TOKEN" : null,
  ].filter(Boolean);
  logMigrationEvent("configuration_failed", {
    errorCode: "missing_required_environment",
    missingEnvironment,
  });
  throw new Error(
    "Set LOCATION_API_URL and FIREBASE_ID_TOKEN before running this migration.",
  );
}

const apiBase = new URL(locationApiUrl);
const isLocal =
  apiBase.hostname === "localhost" ||
  apiBase.hostname === "127.0.0.1" ||
  apiBase.hostname === "[::1]";
if (apiBase.protocol !== "https:" && !isLocal) {
  logMigrationEvent("configuration_failed", {
    errorCode: "location_api_url_must_use_https",
  });
  throw new Error("LOCATION_API_URL must use HTTPS outside localhost.");
}

class MigrationHttpError extends Error {
  constructor(status, message, code = `http_${status}`) {
    super(message);
    this.name = "MigrationHttpError";
    this.status = status;
    this.code = code;
  }
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function postJson(path, body) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    logMigrationEvent("api_request_started", {
      route: path,
      attempt,
    });
    let response;
    try {
      response = await fetch(new URL(path, apiBase), {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${firebaseIdToken}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      if (attempt === MAX_ATTEMPTS) {
        logMigrationEvent("api_request_failed", {
          route: path,
          attempt,
          errorCode: "network_or_timeout",
        });
        throw new Error(
          `${path} failed after ${MAX_ATTEMPTS} attempts due to a network or timeout error.`,
        );
      }
      logMigrationEvent("api_request_retrying", {
        route: path,
        attempt,
        errorCode: "network_or_timeout",
      });
      await wait(500 * 2 ** (attempt - 1) + Math.floor(Math.random() * 250));
      continue;
    }

    if (RETRYABLE_STATUSES.has(response.status)) {
      if (attempt === MAX_ATTEMPTS) {
        logMigrationEvent("api_request_failed", {
          route: path,
          attempt,
          errorCode: `http_${response.status}`,
          httpStatus: response.status,
        });
        throw new MigrationHttpError(
          response.status,
          `${path} failed after ${MAX_ATTEMPTS} attempts (HTTP ${response.status}).`,
        );
      }
      logMigrationEvent("api_request_retrying", {
        route: path,
        attempt,
        errorCode: `http_${response.status}`,
        httpStatus: response.status,
      });
      await wait(500 * 2 ** (attempt - 1) + Math.floor(Math.random() * 250));
      continue;
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      logMigrationEvent("api_request_failed", {
        route: path,
        attempt,
        errorCode: "invalid_json_response",
        httpStatus: response.status,
      });
      throw new MigrationHttpError(
        response.status,
        `${path} returned invalid JSON (HTTP ${response.status}).`,
        "invalid_json_response",
      );
    }
    if (!response.ok) {
      logMigrationEvent("api_request_failed", {
        route: path,
        attempt,
        errorCode: `http_${response.status}`,
        httpStatus: response.status,
      });
      const message =
        typeof payload?.error === "string"
          ? payload.error.replace(/[\r\n]/g, " ").slice(0, 240)
          : "Unknown service error";
      throw new MigrationHttpError(
        response.status,
        `${path} failed with HTTP ${response.status}: ${message}`,
        typeof payload?.errorCode === "string"
          ? payload.errorCode
          : `http_${response.status}`,
      );
    }
    logMigrationEvent("api_request_succeeded", {
      route: path,
      attempt,
      httpStatus: response.status,
    });
    return payload;
  }
  throw new Error(`${path} failed unexpectedly.`);
}

function validateScanPage(scan) {
  const isValidationIssueList = (issues) =>
    Array.isArray(issues) &&
    issues.every(
      (issue) =>
        issue &&
        typeof issue.path === "string" &&
        typeof issue.code === "string",
    );
  if (
    !scan ||
    !Number.isInteger(scan.scannedDocuments) ||
    scan.scannedDocuments < 0 ||
    !Number.isInteger(scan.approvedPropertiesScanned) ||
    scan.approvedPropertiesScanned < 0 ||
    !Array.isArray(scan.propertyIds) ||
    !scan.propertyIds.every(
      (id) => typeof id === "string" && id.length > 0 && !id.includes("/"),
    ) ||
    (scan.nextPageToken !== null &&
      typeof scan.nextPageToken !== "string") ||
    !Array.isArray(scan.alreadyNormalizedPropertyIds) ||
    !scan.alreadyNormalizedPropertyIds.every(
      (id) => typeof id === "string" && id.length > 0 && !id.includes("/"),
    ) ||
    !Array.isArray(scan.propertyValidationIssues) ||
    scan.propertyValidationIssues.length !== scan.propertyIds.length ||
    !scan.propertyValidationIssues.every(
      (entry, index) =>
        entry &&
        entry.propertyId === scan.propertyIds[index] &&
        isValidationIssueList(entry.issues),
    ) ||
    !Array.isArray(scan.skippedProperties) ||
    !scan.skippedProperties.every(
      (entry) =>
        entry &&
        typeof entry.propertyId === "string" &&
        entry.propertyId.length > 0 &&
        !entry.propertyId.includes("/") &&
        (entry.reason === "missing_location" ||
          entry.reason === "invalid_coordinates") &&
        isValidationIssueList(entry.validationIssues),
    )
  ) {
    throw new Error("The location service returned an invalid scan response.");
  }
}

const counts = {
  documentsScanned: 0,
  approvedPropertiesScanned: 0,
  invalidFound: 0,
  scanned: 0,
  migrated: 0,
  persisted: 0,
  ready: 0,
  schemaValidated: 0,
  skipped: 0,
  unresolved: 0,
  failed: 0,
  firestoreWriteFailed: 0,
};
const outcomes = [];
console.log(`Starting approved property location backfill (${mode}).`);

let pageToken;
let fatalError;
try {
  do {
    const scan = await postJson("/api/location/backfill/scan", {
      ...(pageToken ? { pageToken } : {}),
    });
    validateScanPage(scan);
    const invalidFound =
      scan.propertyIds.length + scan.skippedProperties.length;
    counts.documentsScanned += scan.scannedDocuments;
    counts.approvedPropertiesScanned += scan.approvedPropertiesScanned;
    counts.invalidFound += invalidFound;
    logMigrationEvent("scan_page_received", {
      scannedDocuments: scan.scannedDocuments,
      approvedProperties: scan.approvedPropertiesScanned,
      candidateCount: scan.propertyIds.length,
      invalidFound,
      alreadyNormalizedCount: scan.alreadyNormalizedPropertyIds.length,
      skippedCount: scan.skippedProperties.length,
    });

    counts.skipped +=
      scan.skippedProperties.length +
      scan.alreadyNormalizedPropertyIds.length;
    outcomes.push(
      ...scan.skippedProperties.map((entry) => ({
        propertyId: entry.propertyId,
        status: "skipped",
        reason: entry.reason,
        validationIssues: entry.validationIssues,
      })),
    );
    outcomes.push(
      ...scan.alreadyNormalizedPropertyIds.map((propertyId) => ({
        propertyId,
        status: "skipped",
        reason: "already_normalized",
      })),
    );
    const candidateIssues = new Map(
      scan.propertyValidationIssues.map((entry) => [
        entry.propertyId,
        entry.issues,
      ]),
    );

    for (const [index, propertyId] of scan.propertyIds.entries()) {
      counts.scanned++;
      let currentStatus = "failed";
      const validationIssues = candidateIssues.get(propertyId) ?? [];
      try {
        const result = await postJson(
          "/api/location/backfill/property",
          {
            propertyId,
            dryRun: !applyChanges,
          },
        );
        if (
          !result ||
          !["already_normalized", "unresolved", "ready", "updated"].includes(
            result.status,
          )
        ) {
          throw new Error("The location service returned an invalid result.");
        }
        const status =
          result.status === "already_normalized"
            ? "skipped"
            : result.status === "updated"
              ? "migrated"
              : result.status;
        counts[status]++;
        if (status === "ready" || status === "migrated") {
          counts.schemaValidated++;
        }
        if (status === "migrated") {
          counts.persisted++;
        }
        currentStatus = status;
        outcomes.push({
          propertyId,
          status,
          validationIssues,
          ...(typeof result.reason === "string"
            ? { reason: result.reason }
            : {}),
        });
        logMigrationEvent("property_outcome", {
          propertyId,
          status,
          ...(typeof result.reason === "string"
            ? { reason: result.reason }
            : {}),
        });
      } catch (error) {
        if (
          error instanceof MigrationHttpError &&
          (error.status === 401 || error.status === 403)
        ) {
          fatalError = error;
          currentStatus = "failed";
          for (const remainingId of scan.propertyIds.slice(index)) {
            counts.failed++;
            outcomes.push({
              propertyId: remainingId,
              status: "failed",
              reason: error.code,
              validationIssues: candidateIssues.get(remainingId) ?? [],
            });
            logMigrationEvent("property_outcome", {
              propertyId: remainingId,
              status: "failed",
              errorCode: error.code,
            });
          }
          break;
        }
        if (
          error instanceof MigrationHttpError &&
          (error.status === 404 || error.status === 409)
        ) {
          counts.skipped++;
          currentStatus = "skipped";
          outcomes.push({
            propertyId,
            status: "skipped",
            reason: error.code,
            validationIssues,
          });
          logMigrationEvent("property_outcome", {
            propertyId,
            status: "skipped",
            errorCode: error.code,
          });
          if (
            error.code.startsWith("firestore_patch_") ||
            error.code.startsWith("firestore_readback_") ||
            error.code === "firestore_precondition_conflict"
          ) {
            counts.firestoreWriteFailed++;
          }
        } else {
          counts.failed++;
          if (
            error instanceof MigrationHttpError &&
            (error.code.startsWith("firestore_patch_") ||
              error.code.startsWith("firestore_readback_"))
          ) {
            counts.firestoreWriteFailed++;
          }
          currentStatus = "failed";
          outcomes.push({
            propertyId,
            status: "failed",
            validationIssues,
            reason:
              error instanceof MigrationHttpError
                ? error.code
                : "network_or_unexpected_failure",
          });
          logMigrationEvent("property_outcome", {
            propertyId,
            status: "failed",
            errorCode:
              error instanceof MigrationHttpError
                ? error.code
                : "network_or_unexpected_failure",
            ...(error instanceof MigrationHttpError
              ? { httpStatus: error.status }
              : {}),
          });
        }
      }

      console.log(`${mode}: ${propertyId} - ${currentStatus}`);
      if (!fatalError && index < scan.propertyIds.length - 1) {
        await wait(1_000);
      }
      if (fatalError) break;
    }

    if (fatalError) break;
    pageToken = scan.nextPageToken ?? undefined;
  } while (pageToken);
} catch (error) {
  fatalError = error;
}

console.log(
  JSON.stringify(
    {
      mode,
      ...counts,
      outcomes,
    },
    null,
    2,
  ),
);
if (fatalError) {
  console.error(
    `Migration stopped: ${
      fatalError instanceof Error
        ? fatalError.message
        : "Unknown scan or authentication failure"
    }`,
  );
}
if (!applyChanges) {
  console.log("Dry run complete. No documents were changed.");
}
if (fatalError || counts.failed > 0) {
  process.exitCode = 1;
}
