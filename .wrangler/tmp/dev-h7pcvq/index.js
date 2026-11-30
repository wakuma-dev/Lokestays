var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// workers/location-service/src/utils/distance.util.ts
var EARTH_RADIUS_METERS = 6371e3;
function calculateDistance(origin, destination) {
  const toRadians = /* @__PURE__ */ __name((degrees) => degrees * Math.PI / 180, "toRadians");
  const latitudeDifference = toRadians(
    destination.latitude - origin.latitude
  );
  const longitudeDifference = toRadians(
    destination.longitude - origin.longitude
  );
  const originLatitude = toRadians(origin.latitude);
  const destinationLatitude = toRadians(destination.latitude);
  const haversine = Math.sin(latitudeDifference / 2) ** 2 + Math.cos(originLatitude) * Math.cos(destinationLatitude) * Math.sin(longitudeDifference / 2) ** 2;
  const centralAngle = 2 * Math.atan2(
    Math.sqrt(haversine),
    Math.sqrt(1 - haversine)
  );
  return EARTH_RADIUS_METERS * centralAngle;
}
__name(calculateDistance, "calculateDistance");

// workers/location-service/src/services/overpass.service.ts
var MAX_RESULTS = 30;
var OVERPASS_TIMEOUT_SECONDS = 20;
var OVERPASS_USER_AGENT = "Lokestays/1.0 (https://lokestays.com; location discovery)";
var OverpassServiceError = class extends Error {
  static {
    __name(this, "OverpassServiceError");
  }
  constructor(message) {
    super(message);
    this.name = "OverpassServiceError";
  }
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord, "isRecord");
function isValidCoordinate(latitude, longitude) {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}
__name(isValidCoordinate, "isValidCoordinate");
function parseOverpassResponse(value) {
  if (!isRecord(value) || !Array.isArray(value.elements)) {
    throw new OverpassServiceError(
      "Invalid response received from OpenStreetMap."
    );
  }
  const elements = [];
  for (const item of value.elements) {
    if (!isRecord(item)) {
      throw new OverpassServiceError(
        "Invalid Overpass element."
      );
    }
    const { type, id, lat, lon, center, tags } = item;
    if (type !== "node" && type !== "way" && type !== "relation" || typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
      throw new OverpassServiceError(
        "Invalid Overpass element metadata."
      );
    }
    let validatedTags;
    if (tags !== void 0) {
      if (!isRecord(tags) || !Object.values(tags).every(
        (tag) => typeof tag === "string"
      )) {
        throw new OverpassServiceError(
          "Invalid Overpass element tags."
        );
      }
      validatedTags = {};
      for (const [key, tag] of Object.entries(tags)) {
        if (typeof tag !== "string") {
          throw new OverpassServiceError(
            "Invalid Overpass element tag."
          );
        }
        validatedTags[key] = tag;
      }
    }
    let validatedCenter;
    if (center !== void 0) {
      if (!isRecord(center) || typeof center.lat !== "number" || typeof center.lon !== "number" || !isValidCoordinate(center.lat, center.lon)) {
        throw new OverpassServiceError(
          "Invalid Overpass element center."
        );
      }
      validatedCenter = {
        lat: center.lat,
        lon: center.lon
      };
    }
    if (type === "node") {
      if (typeof lat !== "number" || typeof lon !== "number" || !isValidCoordinate(lat, lon)) {
        throw new OverpassServiceError(
          "Invalid Overpass node coordinates."
        );
      }
      elements.push({
        type,
        id,
        lat,
        lon,
        ...validatedTags === void 0 ? {} : { tags: validatedTags }
      });
      continue;
    }
    elements.push({
      type,
      id,
      ...validatedCenter === void 0 ? {} : { center: validatedCenter },
      ...validatedTags === void 0 ? {} : { tags: validatedTags }
    });
  }
  return elements;
}
__name(parseOverpassResponse, "parseOverpassResponse");
function classifyPlace(tags) {
  const tourism = tags.tourism;
  const historic = tags.historic;
  const natural = tags.natural;
  const leisure = tags.leisure;
  const shop = tags.shop;
  const amenity = tags.amenity;
  const railway = tags.railway;
  const aeroway = tags.aeroway;
  const waterway = tags.waterway;
  if (["museum", "attraction", "viewpoint"].includes(
    tourism ?? ""
  ) || [
    "monument",
    "castle",
    "archaeological_site",
    "memorial"
  ].includes(historic ?? "")) {
    return "attraction";
  }
  if (leisure === "park" || ["water", "peak", "wood"].includes(natural ?? "") || waterway === "waterfall") {
    return "nature";
  }
  if (["mall", "department_store"].includes(shop ?? "") || amenity === "marketplace") {
    return "shopping";
  }
  if (["restaurant", "cafe", "fast_food"].includes(
    amenity ?? ""
  )) {
    return "restaurant";
  }
  if (aeroway === "aerodrome" || amenity === "bus_station" || railway === "station") {
    return "transportation";
  }
  return null;
}
__name(classifyPlace, "classifyPlace");
function getElementCoordinates(element) {
  if (element.type === "node") {
    if (element.lat === void 0 || element.lon === void 0) {
      return null;
    }
    return {
      latitude: element.lat,
      longitude: element.lon
    };
  }
  if (element.center === void 0) {
    return null;
  }
  return {
    latitude: element.center.lat,
    longitude: element.center.lon
  };
}
__name(getElementCoordinates, "getElementCoordinates");
function normalizePlace(element) {
  const tags = element.tags;
  if (tags === void 0 || tags.name === void 0 || tags.name.trim().length === 0) {
    return null;
  }
  const category = classifyPlace(tags);
  const coordinates = getElementCoordinates(element);
  if (category === null || coordinates === null) {
    return null;
  }
  return {
    id: `${element.type}/${element.id}`,
    name: tags.name.trim(),
    category,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude
  };
}
__name(normalizePlace, "normalizePlace");
function buildOverpassQuery(request) {
  const { latitude, longitude, radiusMeters } = request;
  const around = `around:${radiusMeters},${latitude},${longitude}`;
  return `
    [out:json][timeout:${OVERPASS_TIMEOUT_SECONDS}];
    (
      nwr(${around})[name][tourism];
      nwr(${around})[name][historic];
      nwr(${around})[name][leisure=park];
      nwr(${around})[name][natural];
      nwr(${around})[name][shop];
      nwr(${around})[name][amenity~"^(restaurant|cafe|fast_food|marketplace|bus_station)$"];
      nwr(${around})[name][aeroway=aerodrome];
      nwr(${around})[name][railway=station];
      nwr(${around})[name][waterway=waterfall];
    );
    out center tags;
  `;
}
__name(buildOverpassQuery, "buildOverpassQuery");
var ALLOWED_OVERPASS_HOSTS = /* @__PURE__ */ new Set([
  "overpass-api.de",
  "ethiopia.overpass.openplaceguide.org"
]);
function validateOverpassUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new OverpassServiceError("Invalid Overpass service URL.");
  }
  if (url.protocol !== "https:" || !ALLOWED_OVERPASS_HOSTS.has(url.hostname) || url.pathname !== "/api/interpreter" || url.username !== "" || url.password !== "") {
    throw new OverpassServiceError("Overpass service URL is not allowed.");
  }
  return url;
}
__name(validateOverpassUrl, "validateOverpassUrl");
async function discoverNearbyPlaces(request, overpassUrl, signal) {
  const url = validateOverpassUrl(overpassUrl);
  const query = buildOverpassQuery(request);
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        "User-Agent": OVERPASS_USER_AGENT
      },
      body: new URLSearchParams({
        data: query
      }),
      signal
    });
  } catch (error) {
    if (signal.aborted) {
      throw new OverpassServiceError(
        "OpenStreetMap request timed out or was aborted."
      );
    }
    throw new OverpassServiceError(
      "Unable to reach the OpenStreetMap service."
    );
  }
  if (!response.ok) {
    throw new OverpassServiceError(
      `OpenStreetMap returned HTTP ${response.status}.`
    );
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new OverpassServiceError(
      "OpenStreetMap returned invalid JSON."
    );
  }
  const elements = parseOverpassResponse(payload);
  const uniquePlaces = /* @__PURE__ */ new Map();
  const origin = {
    latitude: request.latitude,
    longitude: request.longitude
  };
  for (const element of elements) {
    const place = normalizePlace(element);
    if (place === null || uniquePlaces.has(place.id)) {
      continue;
    }
    const distanceMeters = calculateDistance(
      origin,
      {
        latitude: place.latitude,
        longitude: place.longitude
      }
    );
    if (distanceMeters > request.radiusMeters) {
      continue;
    }
    uniquePlaces.set(place.id, {
      ...place,
      distanceMeters: Math.round(distanceMeters)
    });
  }
  return [...uniquePlaces.values()].sort(
    (firstPlace, secondPlace) => firstPlace.distanceMeters - secondPlace.distanceMeters
  ).slice(0, MAX_RESULTS);
}
__name(discoverNearbyPlaces, "discoverNearbyPlaces");

// workers/location-service/src/index.ts
var MAX_BODY_SIZE = 2048;
var REQUEST_TIMEOUT_MS = 25e3;
var ALLOWED_RADIUS_MIN = 100;
var ALLOWED_RADIUS_MAX = 5e3;
function getCorsHeaders(origin, env) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  });
  const allowedOrigins = env.ALLOWED_ORIGINS.split(",").map((value) => value.trim()).filter((value) => value.length > 0);
  if (origin !== null && allowedOrigins.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}
__name(getCorsHeaders, "getCorsHeaders");
function createResponse(data, status, corsHeaders) {
  const headers = new Headers(corsHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(JSON.stringify(data), {
    status,
    headers
  });
}
__name(createResponse, "createResponse");
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord2, "isRecord");
function isNearbyPlacesRequest(value) {
  if (!isRecord2(value)) {
    return false;
  }
  const { latitude, longitude, radiusMeters } = value;
  if (typeof latitude !== "number" || typeof longitude !== "number" || typeof radiusMeters !== "number") {
    return false;
  }
  return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180 && Number.isInteger(radiusMeters) && radiusMeters >= ALLOWED_RADIUS_MIN && radiusMeters <= ALLOWED_RADIUS_MAX;
}
__name(isNearbyPlacesRequest, "isNearbyPlacesRequest");
async function handleRequest(request, env) {
  const origin = request.headers.get("Origin");
  const corsHeaders = getCorsHeaders(origin, env);
  if (origin !== null && !corsHeaders.has("Access-Control-Allow-Origin")) {
    return createResponse(
      { error: "Origin not allowed." },
      403,
      corsHeaders
    );
  }
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }
  if (request.method !== "POST") {
    return createResponse(
      { error: "Method not allowed." },
      405,
      corsHeaders
    );
  }
  const contentType = request.headers.get("Content-Type");
  if (contentType === null || !contentType.toLowerCase().startsWith("application/json")) {
    return createResponse(
      { error: "Content-Type must be application/json." },
      415,
      corsHeaders
    );
  }
  const contentLength = request.headers.get("Content-Length");
  if (contentLength !== null && Number(contentLength) > MAX_BODY_SIZE) {
    return createResponse(
      { error: "Request body is too large." },
      413,
      corsHeaders
    );
  }
  let body;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_SIZE) {
      return createResponse(
        { error: "Request body is too large." },
        413,
        corsHeaders
      );
    }
    body = JSON.parse(rawBody);
  } catch {
    return createResponse(
      { error: "Invalid JSON request body." },
      400,
      corsHeaders
    );
  }
  if (!isNearbyPlacesRequest(body)) {
    return createResponse(
      { error: "Invalid coordinates or search radius." },
      400,
      corsHeaders
    );
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );
  try {
    const places = await discoverNearbyPlaces(
      body,
      env.OVERPASS_URL,
      controller.signal
    );
    return createResponse(
      {
        places,
        total: places.length
      },
      200,
      corsHeaders
    );
  } catch (error) {
    console.error(
      "[Location Service] Discovery failed:",
      error instanceof Error ? error.message : "Unknown error"
    );
    return createResponse(
      {
        error: "Nearby places are temporarily unavailable."
      },
      503,
      corsHeaders
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
__name(handleRequest, "handleRequest");
var src_default = {
  async fetch(request, env) {
    return handleRequest(request, env);
  }
};

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-D0a25f/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-D0a25f/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
