import { useNearbyPlaces } from "@/feature/location/queries/useNearbyPlaces";
import type { Coordinates } from "@/feature/location/types/location.types";
interface LocationHighlightsProps {
  coordinates: Coordinates;
}
const CATEGORY_LABELS: Record<string, string> = {
  attraction: "Attractions",
  nature: "Nature",
  shopping: "Shopping",
  restaurant: "Restaurants",
  transportation: "Transportation",
};

function formatDistance(distanceMeters: number): string {
  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} m`;
  }

  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

export default function LocationHighlights({
  coordinates,
}: LocationHighlightsProps) {
  const {
    data,
    isPending,
    isError,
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

  const places = data?.places ?? [];

  return (
    <section className="mt-8 space-y-5">
      <div>
        <h2 className="text-xl font-semibold">What's nearby</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Places and attractions around this property.
        </p>
      </div>

      {places.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No nearby places were found within 2 km.
        </p>
      ) : (
        <div className="space-y-5">
          {places.map((place) => (
            <article
              key={place.id}
              className="flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <h3 className="truncate text-sm font-medium">
                  {place.name}
                </h3>

                <p className="mt-1 text-xs text-muted-foreground">
                  {CATEGORY_LABELS[place.category] ?? place.category}
                </p>
              </div>

              <span className="shrink-0 text-sm text-muted-foreground">
                {formatDistance(place.distanceMeters)}
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}