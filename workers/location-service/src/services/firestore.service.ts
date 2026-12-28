import type { Env } from "../types/location.types";
import type { NormalizedPropertyLocation } from "../../../../src/feature/property/types/location.types";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
const FIREBASE_SIGNING_KEYS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

export interface FirebaseIdentity {
  uid: string;
}

interface FirestoreDocument {
  updateTime: string;
  hostId: string;
  status: string;
}
interface FirebaseSigningKey extends JsonWebKey {
  kid: string;
}

export class FirestoreServiceError extends Error {
  public readonly status: number;

  constructor(
    message: string,
    status: number,
  ) {
    super(message);
    this.name = "FirestoreServiceError";
    this.status = status;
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
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      "Unable to load Firebase signing keys.",
      503,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FirestoreServiceError(
      "Firebase returned invalid signing keys.",
      502,
    );
  }
  if (!isRecord(payload) || !Array.isArray(payload.keys)) {
    throw new FirestoreServiceError(
      "Firebase returned invalid signing keys.",
      502,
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
    );
  }

  const signingKey = (await getFirebaseSigningKeys()).find(
    (key) => key.kid === header.kid,
  );
  if (!signingKey) {
    throw new FirestoreServiceError(
      "Firebase authentication token uses an unknown signing key.",
      401,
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
    );
  }
  if (!validSignature) {
    throw new FirestoreServiceError(
      "Firebase authentication token signature is invalid.",
      401,
    );
  }

  return { uid: claims.sub };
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
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      "Firestore service account authentication failed.",
      503,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FirestoreServiceError(
      "Google returned invalid authentication data.",
      502,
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
    );
  }
  if (response.status === 404) {
    throw new FirestoreServiceError(
      "Property draft was not found.",
      404,
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      `Firestore property read failed with HTTP ${response.status}.`,
      response.status === 403 ? 503 : 502,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FirestoreServiceError(
      "Firestore returned invalid property data.",
      502,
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
    );
  }
  return {
    hostId: payload.fields.hostId.stringValue,
    status: payload.fields.status.stringValue,
    updateTime: payload.updateTime,
  };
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

  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/propertyDrafts/${encodeURIComponent(propertyId)}`,
  );
  url.searchParams.append("updateMask.fieldPaths", "location");
  url.searchParams.append("updateMask.fieldPaths", "updatedAt");
  url.searchParams.set(
    "currentDocument.updateTime",
    document.updateTime,
  );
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
                latitude: {
                  doubleValue: location.latitude,
                },
                longitude: {
                  doubleValue: location.longitude,
                },
                address: { stringValue: location.address },
                city: { stringValue: location.city },
                cityId: { stringValue: location.cityId },
                neighborhood: {
                  stringValue: location.neighborhood,
                },
                district: location.district
                  ? { stringValue: location.district }
                  : { nullValue: null },
                region: location.region
                  ? { stringValue: location.region }
                  : { nullValue: null },
                country: { stringValue: location.country },
                countryCode: {
                  stringValue: location.countryCode,
                },
                geographicProvider: {
                  stringValue: location.geographicProvider,
                },
                cityAreaId: {
                  integerValue: String(location.cityAreaId),
                },
                featureOsmType: location.featureOsmType
                  ? { stringValue: location.featureOsmType }
                  : { nullValue: null },
                featureOsmId: location.featureOsmId
                  ? {
                      integerValue: String(location.featureOsmId),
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
    );
  }
  if (response.status === 409 || response.status === 412) {
    throw new FirestoreServiceError(
      "This property changed while its location was being saved. Reload and try again.",
      409,
    );
  }
  if (!response.ok) {
    throw new FirestoreServiceError(
      `Firestore property update failed with HTTP ${response.status}.`,
      response.status === 403 ? 503 : 502,
    );
  }
}
