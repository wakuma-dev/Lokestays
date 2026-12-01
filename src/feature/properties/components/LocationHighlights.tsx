import { useNearbyPlaces } from "@/feature/location/queries/useNearbyPlaces";
import type { Coordinates } from "@/feature/location/types/location.types";
interface LocationHighlightsProps {
  coordinates: Coordinates;
  neighborhood?: string;
  city?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  attraction: "Attractions",
  nature: "Nature",
  shopping: "Shopping",
  restaurant: "Restaurants",
  transportation: "Transportation",
};

export default function LocationHighlights({
  coordinates,
  neighborhood,
  city,
}: LocationHighlightsProps) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useNearbyPlaces({
    coordinates,
    radiusMeters: 2000,
  });

  if (isPending) {
    return (
      <section className="mt-8 space-y-4" aria-live="polite">
        <h2 className="text-xl font-semibold">What's nearby</h2>
        <p className="text-sm text-muted-foreground">
          Finding nearby places...
        </p>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">What's nearby</h2>

        <p className="text-sm text-muted-foreground">
          We couldn't load nearby places.
        </p>

        <p role="status" className="text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : "The location service is unavailable."}
        </p>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="text-sm font-medium underline underline-offset-4 disabled:opacity-50"
        >
          {isFetching ? "Retrying..." : "Try again"}
        </button>
      </section>
    );
  }

  const places = data?.places.slice(0, 5) ?? [];
  const nearbyLandmark = places[0];
  const nearbyCategories = [
    ...new Set(
      places.map((place) =>
        (CATEGORY_LABELS[place.category] ?? place.category).toLowerCase(),
      ),
    ),
  ];
  const heading = nearbyLandmark
    ? `Near ${nearbyLandmark.name}`
    : neighborhood?.trim()
      ? `Near ${neighborhood.trim()}`
      : city?.trim()
        ? `Explore ${city.trim()}`
        : "Explore the neighborhood";
  const description = nearbyLandmark
    ? `Discover ${nearbyCategories.join(", ")} around ${neighborhood?.trim() || city?.trim() || "this property"}.`
    : "Discover places and attractions around this property.";

  return (
    <section className="space-y-3">
      <div className="flex flex-col space-y-1.5">
        <h2 className="text-[16px] leading-[20px] tracking-tight text-[#222222] font-medium">
          {heading}
        </h2>
        <p className="text-[14px] leading-[16px] text-[#6c6c6c] tracking-normal font-normal">
          {description}
        </p>
      </div>

      {places.length === 0 ? (
        <p className="text-[14px] leading-[16px] font-normal tracking-normal text-[#6c6c6c]">
          No nearby places were found within 2 km.
        </p>
      ) : (
        <div className="space-y-3">
          <h3 className="text-[14px] font-medium text-[#222222]">
            Nearby places
          </h3>
          {places.map((place) => (
            <article
              key={place.id}
              className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="truncate text-[14px] leading-[16px] text-[#222222] font-medium">
                  {place.name}
                </h3>
              <p className="text-[14px] leading-[16px] font-normal tracking-normal text-[#6c6c6c]">
                  {CATEGORY_LABELS[place.category] ?? place.category}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}