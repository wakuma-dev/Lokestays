import { nearbyPlacesRequestSchema, nearbyPlacesResponseSchema, type NearbyPlacesApiResponse} from "../schema/nearby-places.schema";
const LOCATION_API_URL = import.meta.env.VITE_LOCATION_API_URL;
export class LocationApiError extends Error{
    public readonly status: number;
    constructor(message: string, status: number){
        super(message);
        this.name = "LocationApiError";
        this.status = status;
    }
}
export async function fetchNearbyPlaces(
  input: unknown,
  signal: AbortSignal,
): Promise<NearbyPlacesApiResponse> {
  const request = nearbyPlacesRequestSchema.safeParse(input);

  if (!request.success) {
    throw new LocationApiError(
      "Invalid location request parameters.",
      400,
    );
  }

  if (!LOCATION_API_URL) {
    throw new LocationApiError(
      "Location API URL is not configured.",
      500,
    );
  }

  let response: Response;

  try {
    response = await fetch(LOCATION_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(request.data),
      signal,
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }

    throw new LocationApiError(
      "Unable to connect to the location service.",
      503,
    );
  }

  if (!response.ok) {
    throw new LocationApiError(
      "The location service could not complete your request.",
      response.status,
    );
  }

  let responseBody: unknown;

  try {
    responseBody = await response.json();
  } catch {
    throw new LocationApiError(
      "The location service returned invalid JSON.",
      502,
    );
  }

  const result = nearbyPlacesResponseSchema.safeParse(responseBody);

  if (!result.success) {
    throw new LocationApiError(
      "The location service returned an invalid response.",
      502,
    );
  }

  return result.data;
}