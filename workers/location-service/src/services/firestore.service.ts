import type { Env } from "../types/location.types";
import type { NormalizedPropertyLocation } from "../../../../src/feature/property/types/location.types";
import { normalizedPropertyLocationSchema } from "../../../../src/feature/property/schema/location.schema";
import { logLocationBackfillDiagnostic } from "./location-backfill.diagnostics";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
const FIREBASE_SIGNING_KEYS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
export interface FirebaseIdentity {
  uid: string;
  isAdmin: boolean;
}
export interface LocationValidationIssue {
  path: string;
  code: string;
}
interface FirestoreDocument {
  updateTime: string;
  hostId: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
  hasNormalizedLocation: boolean;
  normalizedLocation: NormalizedPropertyLocation | null;
}
const normalizedLocationFields: Array<
  keyof NormalizedPropertyLocation
> = [
  "latitude",
  "longitude",
  "address",
  "city",
  "cityId",
  "neighborhood",
  "country",
  "countryCode",
  "district",
  "region",
  "geographicProvider",
  "cityAreaId",
  "featureOsmType",
  "featureOsmId",
];
export interface ApprovedLocationCandidatePage {
  propertyIds: string[];
  nextPageToken: string | null;
  scannedDocuments: number;
  approvedPropertiesScanned: number;
  alreadyNormalizedPropertyIds: string[];
  propertyValidationIssues: Array<{
    propertyId: string;
    issues: LocationValidationIssue[];
  }>;
  skippedProperties: Array<{
    propertyId: string;
    reason: "missing_location" | "invalid_coordinates";
    validationIssues: LocationValidationIssue[];
  }>;
}
export type ApprovedPropertyLocationCheck =
  | { status: "already_normalized" }
  | {
      status: "needs_backfill";
      latitude: number;
      longitude: number;
      updateTime: string;
    };
interface FirebaseSigningKey extends JsonWebKey {
  kid: string;
}

export class FirestoreServiceError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(
    message: string,
    status: number,
    code = "firestore_service_error",
  ) {
    super(message);
    this.name = "FirestoreServiceError";
    this.status = status;
    this.code = code;
  }
}

let cachedSigningKeys: {
  keys: FirebaseSigningKey[];
  expiresAt: number;
} | null = null;
let cachedAccessToken: {
  token: string;
  expiresAt: number;
} | null = null;

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getFirestoreString(value: unknown): string | null {
  return isRecord(value) && typeof value.stringValue === "string"
    ? value.stringValue
    : null;
}

function getFirestoreNumber(value: unknown): number | null {
  if (!isRecord(value)) return null;
  if (typeof value.doubleValue === "number") {
    return Number.isFinite(value.doubleValue)
      ? value.doubleValue
      : null;
  }
  if (typeof value.integerValue === "string") {
    const number = Number(value.integerValue);
    return Number.isSafeInteger(number) ? number : null;
  }
  return null;
}

function parseFirestoreLocation(fields: Record<string, unknown>) {
  const nullableString = (value: unknown) => {
    if (isRecord(value) && "nullValue" in value) return null;
    return getFirestoreString(value) ?? undefined;
  };
  const nullableNumber = (value: unknown) => {
    if (isRecord(value) && "nullValue" in value) return null;
    return getFirestoreNumber(value) ?? undefined;
  };
  const candidate = {
    latitude: getFirestoreNumber(fields.latitude),
    longitude: getFirestoreNumber(fields.longitude),
    address: getFirestoreString(fields.address),
    city: getFirestoreString(fields.city),
    cityId: getFirestoreString(fields.cityId),
    neighborhood: nullableString(fields.neighborhood),
    district: nullableString(fields.district),
    region: nullableString(fields.region),
    country: getFirestoreString(fields.country),
    countryCode: getFirestoreString(fields.countryCode),
    geographicProvider: getFirestoreString(fields.geographicProvider),
    cityAreaId: getFirestoreNumber(fields.cityAreaId),
    featureOsmType: nullableString(fields.featureOsmType),
    featureOsmId: nullableNumber(fields.featureOsmId),
  };
  return normalizedPropertyLocationSchema.safeParse(candidate);
}

export function isNormalizedFirestoreLocation(
  fields: unknown,
): boolean {
  if (!isRecord(fields)) return false;
  return parseFirestoreLocation(fields).success;
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(base64);
  return Uint8Array.from(binary, (character) =>
    character.charCodeAt(0),
  );
}

function encodeBase64Url(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function parseJsonSegment(value: string): unknown {
  try {
    return JSON.parse(
      new TextDecoder().decode(decodeBase64Url(value)),
    );
  } catch {
    throw new FirestoreServiceError(
      "Firebase authentication token is malformed.",
      401,
      "firebase_token_malformed",
    );
  }
}

async function getFirebaseSigningKeys(): Promise<FirebaseSigningKey[]> {
  if (
    cachedSigningKeys &&
    cachedSigningKeys.expiresAt > Date.now()
  ) {
    return cachedSigningKeys.keys;
  }

  let response: Response;
  try {
    response = await fetch(FIREBASE_SIGNING_KEYS_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    throw new FirestoreServiceError(
      "Unable to validate Firebase authentication.",
      503,
      "firebase_signing_key_fetch_failed",
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      "Unable to load Firebase signing keys.",
      503,
      "firebase_signing_key_http_error",
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FirestoreServiceError(
      "Firebase returned invalid signing keys.",
      502,
      "firebase_signing_keys_invalid_json",
    );
  }
  if (!isRecord(payload) || !Array.isArray(payload.keys)) {
    throw new FirestoreServiceError(
      "Firebase returned invalid signing keys.",
      502,
      "firebase_signing_keys_invalid_payload",
    );
  }

  const keys: FirebaseSigningKey[] = [];
  for (const value of payload.keys) {
    if (
      isRecord(value) &&
      value.kty === "RSA" &&
      typeof value.kid === "string" &&
      typeof value.n === "string" &&
      typeof value.e === "string"
    ) {
      keys.push({
        kty: "RSA",
        kid: value.kid,
        n: value.n,
        e: value.e,
        alg: "RS256",
        use: "sig",
      });
    }
  }
  if (keys.length === 0) {
    throw new FirestoreServiceError(
      "Firebase returned no usable signing keys.",
      502,
      "firebase_signing_keys_empty",
    );
  }
  cachedSigningKeys = {
    keys,
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  return keys;
}

export async function verifyFirebaseIdentity(
  token: string,
  projectId: string,
): Promise<FirebaseIdentity> {
  const segments = token.split(".");
  if (segments.length !== 3) {
    throw new FirestoreServiceError(
      "Firebase authentication token is malformed.",
      401,
      "firebase_token_malformed",
    );
  }

  const header = parseJsonSegment(segments[0] ?? "");
  const claims = parseJsonSegment(segments[1] ?? "");
  if (
    !isRecord(header) ||
    header.alg !== "RS256" ||
    typeof header.kid !== "string" ||
    !isRecord(claims)
  ) {
    throw new FirestoreServiceError(
      "Firebase authentication token is invalid.",
      401,
      "firebase_token_invalid",
    );
  }

  const now = Math.floor(Date.now() / 1000);
  if (
    claims.aud !== projectId ||
    claims.iss !== `https://securetoken.google.com/${projectId}` ||
    typeof claims.sub !== "string" ||
    claims.sub.length === 0 ||
    claims.sub.length > 128 ||
    typeof claims.exp !== "number" ||
    claims.exp <= now ||
    typeof claims.iat !== "number" ||
    claims.iat > now + 60 ||
    typeof claims.auth_time !== "number" ||
    claims.auth_time > now + 60
  ) {
    throw new FirestoreServiceError(
      "Firebase authentication token is expired or invalid.",
      401,
      "firebase_token_expired_or_invalid",
    );
  }

  const signingKey = (await getFirebaseSigningKeys()).find(
    (key) => key.kid === header.kid,
  );
  if (!signingKey) {
    throw new FirestoreServiceError(
      "Firebase authentication token uses an unknown signing key.",
      401,
      "firebase_signing_key_unknown",
    );
  }

  let validSignature = false;
  try {
    const cryptoKey = await crypto.subtle.importKey(
      "jwk",
      signingKey,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    validSignature = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      decodeBase64Url(segments[2] ?? ""),
      new TextEncoder().encode(`${segments[0]}.${segments[1]}`),
    );
  } catch {
    throw new FirestoreServiceError(
      "Firebase authentication token could not be verified.",
      401,
      "firebase_signature_verification_failed",
    );
  }
  if (!validSignature) {
    throw new FirestoreServiceError(
      "Firebase authentication token signature is invalid.",
      401,
      "firebase_signature_invalid",
    );
  }

  return {
    uid: claims.sub,
    isAdmin: claims.admin === true,
  };
}

async function createServiceAccountAccessToken(
  env: Env,
): Promise<string> {
  if (
    cachedAccessToken &&
    cachedAccessToken.expiresAt > Date.now() + 30_000
  ) {
    return cachedAccessToken.token;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = encodeBase64Url(
    new TextEncoder().encode(
      JSON.stringify({ alg: "RS256", typ: "JWT" }),
    ),
  );
  const claims = encodeBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: env.FIREBASE_SERVICE_ACCOUNT_EMAIL,
        scope: FIRESTORE_SCOPE,
        aud: GOOGLE_TOKEN_URL,
        iat: now,
        exp: now + 3600,
      }),
    ),
  );
  const unsignedAssertion = `${header}.${claims}`;
  const privateKeyPem = env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  let privateKeyBytes: Uint8Array;
  try {
    privateKeyBytes = Uint8Array.from(
      atob(privateKeyPem),
      (character) => character.charCodeAt(0),
    );
  } catch {
    throw new FirestoreServiceError(
      "Firestore service account key is misconfigured.",
      503,
      "firestore_service_account_key_misconfigured",
    );
  }

  let assertion: string;
  try {
    const cryptoKey = await crypto.subtle.importKey(
      "pkcs8",
      privateKeyBytes,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      new TextEncoder().encode(unsignedAssertion),
    );
    assertion = `${unsignedAssertion}.${encodeBase64Url(
      new Uint8Array(signature),
    )}`;
  } catch {
    throw new FirestoreServiceError(
      "Firestore service account key could not be used.",
      503,
      "firestore_service_account_key_invalid",
    );
  }

  let response: Response;
  try {
    response = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type:
          "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new FirestoreServiceError(
      "Unable to authenticate with Firestore.",
      503,
      "firestore_service_account_auth_network_error",
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      "Firestore service account authentication failed.",
      503,
      "firestore_service_account_auth_failed",
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FirestoreServiceError(
      "Google returned invalid authentication data.",
      502,
      "firestore_service_account_auth_invalid_json",
    );
  }
  if (
    !isRecord(payload) ||
    typeof payload.access_token !== "string" ||
    typeof payload.expires_in !== "number"
  ) {
    throw new FirestoreServiceError(
      "Google returned invalid authentication data.",
      502,
      "firestore_service_account_auth_invalid_payload",
    );
  }

  cachedAccessToken = {
    token: payload.access_token,
    expiresAt: Date.now() + payload.expires_in * 1000,
  };
  return cachedAccessToken.token;
}

async function readPropertyDraft(
  projectId: string,
  propertyId: string,
  accessToken: string,
): Promise<FirestoreDocument> {
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/propertyDrafts/${encodeURIComponent(propertyId)}`,
  );
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new FirestoreServiceError(
      "Unable to read the property draft.",
      503,
      "firestore_read_network_or_timeout",
    );
  }
  if (response.status === 404) {
    throw new FirestoreServiceError(
      "Property draft was not found.",
      404,
      "property_not_found",
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      `Firestore property read failed with HTTP ${response.status}.`,
      response.status === 403 ? 503 : 502,
      `firestore_read_http_${response.status}`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FirestoreServiceError(
      "Firestore returned invalid property data.",
      502,
      "firestore_read_invalid_json",
    );
  }
  if (
    !isRecord(payload) ||
    !isRecord(payload.fields) ||
    !isRecord(payload.fields.hostId) ||
    typeof payload.fields.hostId.stringValue !== "string" ||
    !isRecord(payload.fields.status) ||
    typeof payload.fields.status.stringValue !== "string" ||
    typeof payload.updateTime !== "string"
  ) {
    throw new FirestoreServiceError(
      "Firestore property data is invalid.",
      502,
      "firestore_read_invalid_document",
    );
  }
  const locationValue = payload.fields.location;
  const locationFields =
    isRecord(locationValue) &&
    isRecord(locationValue.mapValue) &&
    isRecord(locationValue.mapValue.fields)
      ? locationValue.mapValue.fields
      : null;
  const normalizedLocationValidation = locationFields
    ? parseFirestoreLocation(locationFields)
    : null;
  return {
    hostId: payload.fields.hostId.stringValue,
    status: payload.fields.status.stringValue,
    updateTime: payload.updateTime,
    latitude: locationFields
      ? getFirestoreNumber(locationFields.latitude)
      : null,
    longitude: locationFields
      ? getFirestoreNumber(locationFields.longitude)
      : null,
    hasNormalizedLocation:
      normalizedLocationValidation?.success ?? false,
    normalizedLocation:
      normalizedLocationValidation?.success
        ? normalizedLocationValidation.data
        : null,
  };
}

function getLocationFields(fields: unknown): Record<string, unknown> | null {
  if (
    !isRecord(fields) ||
    !isRecord(fields.location) ||
    !isRecord(fields.location.mapValue) ||
    !isRecord(fields.location.mapValue.fields)
  ) {
    return null;
  }
  return fields.location.mapValue.fields;
}

function getPropertyId(documentName: unknown): string | null {
  if (typeof documentName !== "string") return null;
  const propertyId = documentName.slice(documentName.lastIndexOf("/") + 1);
  return propertyId && !propertyId.includes("/")
    ? propertyId
    : null;
}

export async function scanApprovedLocationCandidates(
  env: Env,
  pageToken?: string,
): Promise<ApprovedLocationCandidatePage> {
  logLocationBackfillDiagnostic("scan_started");
  if (
    !env.FIREBASE_PROJECT_ID ||
    !env.FIREBASE_SERVICE_ACCOUNT_EMAIL ||
    !env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
  ) {
    logLocationBackfillDiagnostic("scan_failed", {
      errorCode: "firestore_service_account_not_configured",
    });
    throw new FirestoreServiceError(
      "Secure property location persistence is not configured.",
      503,
      "firestore_service_account_not_configured",
    );
  }
  const accessToken = await createServiceAccountAccessToken(env);
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/propertyDrafts`,
  );
  url.searchParams.set("pageSize", "100");
  url.searchParams.append("mask.fieldPaths", "status");
  url.searchParams.append("mask.fieldPaths", "location");
  if (pageToken) url.searchParams.set("pageToken", pageToken);

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    logLocationBackfillDiagnostic("scan_failed", {
      errorCode: "firestore_scan_network_or_timeout",
    });
    throw new FirestoreServiceError(
      "Unable to scan approved properties.",
      503,
      "firestore_scan_network_or_timeout",
    );
  }
  if (!response.ok) {
    logLocationBackfillDiagnostic("scan_failed", {
      errorCode: `firestore_scan_http_${response.status}`,
      httpStatus: response.status,
    });
    throw new FirestoreServiceError(
      `Firestore property scan failed with HTTP ${response.status}.`,
      response.status === 403 ? 503 : 502,
      `firestore_scan_http_${response.status}`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FirestoreServiceError(
      "Firestore returned invalid property scan data.",
      502,
      "firestore_scan_invalid_json",
    );
  }
  if (
    !isRecord(payload) ||
    (payload.documents !== undefined &&
      (!Array.isArray(payload.documents) ||
        !payload.documents.every(isRecord))) ||
    (isRecord(payload) &&
      "nextPageToken" in payload &&
      typeof payload.nextPageToken !== "string")
  ) {
    throw new FirestoreServiceError(
      "Firestore returned invalid property scan data.",
      502,
      "firestore_scan_invalid_payload",
    );
  }

  const propertyIds: string[] = [];
  const alreadyNormalizedPropertyIds: string[] = [];
  const propertyValidationIssues: ApprovedLocationCandidatePage["propertyValidationIssues"] = [];
  const skippedProperties: ApprovedLocationCandidatePage["skippedProperties"] = [];
  const documents = Array.isArray(payload.documents)
    ? payload.documents
    : [];
  let approvedPropertiesScanned = 0;
  for (const document of documents) {
    if (
      !isRecord(document.fields) ||
      typeof document.name !== "string" ||
      !isRecord(document.fields.status) ||
      typeof document.fields.status.stringValue !== "string"
    ) {
      throw new FirestoreServiceError(
        "Firestore returned invalid property scan data.",
        502,
      );
    }
    if (document.fields.status.stringValue !== "approved") {
      continue;
    }
    approvedPropertiesScanned++;
    const propertyId = getPropertyId(document.name);
    if (!propertyId) {
      throw new FirestoreServiceError(
        "Firestore returned invalid property scan data.",
        502,
      );
    }
    const locationFields = getLocationFields(document.fields);
    if (!locationFields) {
      skippedProperties.push({
        propertyId,
        reason: "missing_location",
        validationIssues: [{ path: "location", code: "invalid_type" }],
      });
      logLocationBackfillDiagnostic("invalid_property_identified", {
        propertyId,
        reason: "missing_location",
        validationIssues: [{ path: "location", code: "invalid_type" }],
      });
      continue;
    }
    const locationValidation = parseFirestoreLocation(locationFields);
    if (locationValidation.success) {
      alreadyNormalizedPropertyIds.push(propertyId);
      continue;
    }
    const validationIssues: LocationValidationIssue[] =
      locationValidation.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: issue.code,
      }));
    const latitude = getFirestoreNumber(locationFields.latitude);
    const longitude = getFirestoreNumber(locationFields.longitude);
    if (
      latitude === null ||
      latitude < -90 ||
      latitude > 90 ||
      longitude === null ||
      longitude < -180 ||
      longitude > 180
    ) {
      skippedProperties.push({
        propertyId,
        reason: "invalid_coordinates",
        validationIssues,
      });
      logLocationBackfillDiagnostic("coordinates_validation_failed", {
        propertyId,
        errorCode: "invalid_coordinates",
        validationIssues,
      });
      continue;
    }
    propertyIds.push(propertyId);
    propertyValidationIssues.push({
      propertyId,
      issues: validationIssues,
    });
    logLocationBackfillDiagnostic("invalid_property_identified", {
      propertyId,
      validationIssues,
    });
  }

  const result = {
    propertyIds,
    nextPageToken:
      typeof payload.nextPageToken === "string"
        ? payload.nextPageToken
        : null,
    scannedDocuments: documents.length,
    approvedPropertiesScanned,
    alreadyNormalizedPropertyIds,
    propertyValidationIssues,
    skippedProperties,
  };
  logLocationBackfillDiagnostic("scan_page_completed", {
    scannedDocuments: result.scannedDocuments,
    approvedProperties: result.approvedPropertiesScanned,
    candidateCount: result.propertyIds.length,
    alreadyNormalizedCount: result.alreadyNormalizedPropertyIds.length,
    skippedCount: result.skippedProperties.length,
  });
  return result;
}

export async function getApprovedPropertyLocationForBackfill(
  env: Env,
  identity: FirebaseIdentity,
  propertyId: string,
): Promise<ApprovedPropertyLocationCheck> {
  logLocationBackfillDiagnostic("property_check_started", { propertyId });
  if (!identity.isAdmin) {
    throw new FirestoreServiceError(
      "Administrator access is required to backfill approved property locations.",
      403,
      "admin_required",
    );
  }
  if (
    !env.FIREBASE_PROJECT_ID ||
    !env.FIREBASE_SERVICE_ACCOUNT_EMAIL ||
    !env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
  ) {
    throw new FirestoreServiceError(
      "Secure property location persistence is not configured.",
      503,
        "firestore_service_account_not_configured",
    );
  }
  const accessToken = await createServiceAccountAccessToken(env);
    let document: FirestoreDocument;
    try {
      document = await readPropertyDraft(
        env.FIREBASE_PROJECT_ID,
        propertyId,
        accessToken,
      );
    } catch (error: unknown) {
      logLocationBackfillDiagnostic("property_read_failed", {
        propertyId,
        errorCode:
          error instanceof FirestoreServiceError
            ? error.code
            : "firestore_read_unexpected_error",
        ...(error instanceof FirestoreServiceError
          ? { httpStatus: error.status }
          : {}),
      });
      throw error;
    }
  if (document.status !== "approved") {
      logLocationBackfillDiagnostic("property_check_failed", {
        propertyId,
        errorCode: "property_not_approved",
      });
    throw new FirestoreServiceError(
      "Only approved property locations can be backfilled.",
      409,
        "property_not_approved",
    );
  }
  if (document.hasNormalizedLocation) {
      logLocationBackfillDiagnostic("property_already_normalized", {
        propertyId,
      });
    return { status: "already_normalized" };
  }
  if (
    document.latitude === null ||
    document.longitude === null ||
    document.latitude < -90 ||
    document.latitude > 90 ||
    document.longitude < -180 ||
    document.longitude > 180
  ) {
      logLocationBackfillDiagnostic("coordinates_validation_failed", {
        propertyId,
        errorCode: "invalid_coordinates",
      });
    throw new FirestoreServiceError(
      "Property location has no usable coordinates to resolve.",
      422,
        "invalid_coordinates",
    );
  }
    logLocationBackfillDiagnostic("coordinates_validated", { propertyId });
  return {
    status: "needs_backfill",
    latitude: document.latitude,
    longitude: document.longitude,
    updateTime: document.updateTime,
  };
}

async function updatePropertyLocation(
  env: Env,
  propertyId: string,
  accessToken: string,
  updateTime: string,
  location: NormalizedPropertyLocation,
): Promise<void> {
  const parsedLocation =
    normalizedPropertyLocationSchema.safeParse(location);
  if (!parsedLocation.success) {
    throw new FirestoreServiceError(
      "Resolved property location is invalid.",
      422,
      "invalid_resolved_location",
    );
  }
  const normalizedLocation = parsedLocation.data;
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/propertyDrafts/${encodeURIComponent(propertyId)}`,
  );
  url.searchParams.append("updateMask.fieldPaths", "location");
  url.searchParams.append("updateMask.fieldPaths", "updatedAt");
  url.searchParams.set("currentDocument.updateTime", updateTime);
  const updatedAt = new Date().toISOString();
  let response: Response;
  try {
    response = await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        fields: {
          location: {
            mapValue: {
              fields: {
                latitude: { doubleValue: normalizedLocation.latitude },
                longitude: { doubleValue: normalizedLocation.longitude },
                address: { stringValue: normalizedLocation.address },
                city: { stringValue: normalizedLocation.city },
                cityId: { stringValue: normalizedLocation.cityId },
                neighborhood: {
                  stringValue: normalizedLocation.neighborhood,
                },
                district: normalizedLocation.district
                  ? { stringValue: normalizedLocation.district }
                  : { nullValue: null },
                region: normalizedLocation.region
                  ? { stringValue: normalizedLocation.region }
                  : { nullValue: null },
                country: { stringValue: normalizedLocation.country },
                countryCode: {
                  stringValue: normalizedLocation.countryCode,
                },
                geographicProvider: {
                  stringValue: normalizedLocation.geographicProvider,
                },
                cityAreaId: {
                  integerValue: String(normalizedLocation.cityAreaId),
                },
                featureOsmType: normalizedLocation.featureOsmType
                  ? { stringValue: normalizedLocation.featureOsmType }
                  : { nullValue: null },
                featureOsmId: normalizedLocation.featureOsmId
                  ? {
                      integerValue: String(normalizedLocation.featureOsmId),
                    }
                  : { nullValue: null },
              },
            },
          },
          updatedAt: { timestampValue: updatedAt },
        },
      }),
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new FirestoreServiceError(
      "Unable to save the normalized property location.",
      503,
      "firestore_patch_network_or_timeout",
    );
  }
  if (response.status === 409 || response.status === 412) {
    throw new FirestoreServiceError(
      "This property changed while its location was being saved. Reload and try again.",
      409,
      "firestore_precondition_conflict",
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      `Firestore property update failed with HTTP ${response.status}.`,
      response.status === 403 ? 503 : 502,
      `firestore_patch_http_${response.status}`,
    );
  }
}

export async function persistPropertyLocation(
  env: Env,
  identity: FirebaseIdentity,
  propertyId: string,
  location: NormalizedPropertyLocation,
): Promise<void> {
  if (
    !env.FIREBASE_PROJECT_ID ||
    !env.FIREBASE_SERVICE_ACCOUNT_EMAIL ||
    !env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
  ) {
    throw new FirestoreServiceError(
      "Secure property location persistence is not configured.",
      503,
    );
  }
  const accessToken = await createServiceAccountAccessToken(env);
  const document = await readPropertyDraft(
    env.FIREBASE_PROJECT_ID,
    propertyId,
    accessToken,
  );
  if (document.hostId !== identity.uid) {
    throw new FirestoreServiceError(
      "You cannot update this property location.",
      403,
    );
  }
  if (document.status !== "draft") {
    throw new FirestoreServiceError(
      "Only draft property locations can be changed.",
      409,
    );
  }

  await updatePropertyLocation(
    env,
    propertyId,
    accessToken,
    document.updateTime,
    location,
  );
}

export async function persistApprovedPropertyLocation(
  env: Env,
  identity: FirebaseIdentity,
  propertyId: string,
  expectedUpdateTime: string,
  location: NormalizedPropertyLocation,
): Promise<void> {
  logLocationBackfillDiagnostic("firestore_persistence_started", {
    propertyId,
  });
  if (!identity.isAdmin) {
    throw new FirestoreServiceError(
      "Administrator access is required to backfill approved property locations.",
      403,
      "admin_required",
    );
  }
  if (
    !env.FIREBASE_PROJECT_ID ||
    !env.FIREBASE_SERVICE_ACCOUNT_EMAIL ||
    !env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
  ) {
    throw new FirestoreServiceError(
      "Secure property location persistence is not configured.",
      503,
        "firestore_service_account_not_configured",
    );
  }
    const parsedLocation =
      normalizedPropertyLocationSchema.safeParse(location);
    if (!parsedLocation.success) {
      logLocationBackfillDiagnostic("normalized_schema_failed", {
        propertyId,
        errorCode: "normalized_location_schema_invalid",
        validationIssues: parsedLocation.error.issues.map((issue) => ({
          path: issue.path.join("."),
          code: issue.code,
        })),
      });
      throw new FirestoreServiceError(
        "Resolved property location is invalid.",
        422,
        "normalized_location_schema_invalid",
      );
    }
    logLocationBackfillDiagnostic("normalized_schema_validated", {
      propertyId,
    });
  const accessToken = await createServiceAccountAccessToken(env);
    let document: FirestoreDocument;
    try {
      document = await readPropertyDraft(
        env.FIREBASE_PROJECT_ID,
        propertyId,
        accessToken,
      );
    } catch (error: unknown) {
      logLocationBackfillDiagnostic("property_read_failed", {
        propertyId,
        errorCode:
          error instanceof FirestoreServiceError
            ? error.code
            : "firestore_read_unexpected_error",
        ...(error instanceof FirestoreServiceError
          ? { httpStatus: error.status }
          : {}),
      });
      throw error;
    }
  if (document.status !== "approved") {
      logLocationBackfillDiagnostic("firestore_persistence_rejected", {
        propertyId,
        errorCode: "property_not_approved",
      });
    throw new FirestoreServiceError(
      "Only approved property locations can be backfilled.",
      409,
        "property_not_approved",
    );
  }
  if (document.hasNormalizedLocation) {
      logLocationBackfillDiagnostic("firestore_persistence_rejected", {
        propertyId,
        errorCode: "already_normalized",
      });
    throw new FirestoreServiceError(
      "This property location is already normalized.",
      409,
        "already_normalized",
    );
  }
  if (document.updateTime !== expectedUpdateTime) {
      logLocationBackfillDiagnostic("firestore_persistence_rejected", {
        propertyId,
        errorCode: "stale_update_time",
      });
    throw new FirestoreServiceError(
      "This property changed while its location was being resolved. Reload and try again.",
      409,
        "stale_update_time",
    );
  }
  if (
    document.latitude !== location.latitude ||
    document.longitude !== location.longitude
  ) {
    logLocationBackfillDiagnostic("firestore_persistence_rejected", {
      propertyId,
      errorCode: "coordinates_changed",
    });
    throw new FirestoreServiceError(
      "This property location changed while it was being resolved.",
      409,
      "coordinates_changed",
    );
  }

  logLocationBackfillDiagnostic("firestore_patch_started", { propertyId });
  try {
    await updatePropertyLocation(
      env,
      propertyId,
      accessToken,
      expectedUpdateTime,
      parsedLocation.data,
    );
  } catch (error: unknown) {
    logLocationBackfillDiagnostic("firestore_patch_failed", {
      propertyId,
      errorCode:
        error instanceof FirestoreServiceError
          ? error.code
          : "firestore_patch_unexpected_error",
      ...(error instanceof FirestoreServiceError
        ? { httpStatus: error.status }
        : {}),
    });
    throw error;
  }
  logLocationBackfillDiagnostic("firestore_patch_completed", { propertyId });

  logLocationBackfillDiagnostic("firestore_readback_started", { propertyId });
  let persistedDocument: FirestoreDocument;
  try {
    persistedDocument = await readPropertyDraft(
      env.FIREBASE_PROJECT_ID,
      propertyId,
      accessToken,
    );
  } catch (error: unknown) {
    logLocationBackfillDiagnostic("firestore_readback_failed", {
      propertyId,
      errorCode:
        error instanceof FirestoreServiceError
          ? error.code
          : "firestore_readback_unexpected_error",
      ...(error instanceof FirestoreServiceError
        ? { httpStatus: error.status }
        : {}),
    });
    throw error;
  }

  const persistedLocation = persistedDocument.normalizedLocation;
  const sameLocation =
    persistedLocation !== null &&
    normalizedLocationFields.every(
      (field) =>
        persistedLocation[field] === parsedLocation.data[field],
    );
  if (
    persistedDocument.status !== "approved" ||
    persistedDocument.updateTime === expectedUpdateTime ||
    persistedDocument.latitude !== location.latitude ||
    persistedDocument.longitude !== location.longitude ||
    !sameLocation
  ) {
    const errorCode =
      persistedDocument.status !== "approved"
        ? "readback_status_changed"
        : persistedDocument.updateTime === expectedUpdateTime
          ? "readback_update_time_unchanged"
          : persistedDocument.latitude !== location.latitude ||
              persistedDocument.longitude !== location.longitude
            ? "readback_coordinates_changed"
            : "readback_location_mismatch";
    logLocationBackfillDiagnostic("firestore_readback_verification_failed", {
      propertyId,
      errorCode,
    });
    throw new FirestoreServiceError(
      "Persisted property location did not match the validated update.",
      502,
      errorCode,
    );
  }
  logLocationBackfillDiagnostic("firestore_readback_verified", { propertyId });
}
