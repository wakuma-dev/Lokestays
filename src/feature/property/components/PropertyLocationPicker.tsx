import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useLocationResolution, useLocationSearch } from "../queries/photonQueries";
import { useSavePropertyLocation } from "../hooks/useSavePropertyLocation";
import type {
  Coordinates,
  GeocodingFeature,
  NormalizedPropertyLocation,
} from "../types/location.types";

interface PropertyLocationPickerProps {
  propertyId: string;
  initialCoordinates?: Coordinates | null;
  onSaved: (location: NormalizedPropertyLocation) => void;
}

interface MapClickHandlerProps {
  onSelect: (coordinates: Coordinates) => void;
}

interface MapViewportProps {
  coordinates: Coordinates | null;
}

function MapViewport({ coordinates }: MapViewportProps) {
  const map = useMap();
  useEffect(() => {
    if (coordinates) {
      map.flyTo(
        [coordinates.latitude, coordinates.longitude],
        14,
        { animate: false },
      );
    }
  }, [coordinates, map]);
  return null;
}

function MapClickHandler({
  onSelect,
}: MapClickHandlerProps) {
  useMapEvents({
    click(event) {
      onSelect({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });
  return null;
}

function getLocationLabel(location: GeocodingFeature): string {
  return [
    location.name,
    location.city,
    location.country,
  ]
    .filter(
      (value): value is string =>
        typeof value === "string" && value.trim().length > 0,
    )
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(", ");
}

export default function PropertyLocationPicker({
  propertyId,
  initialCoordinates = null,
  onSaved,
}: PropertyLocationPickerProps) {
  const [query, setQuery] = useState("");
  const [coordinates, setCoordinates] =
    useState<Coordinates | null>(initialCoordinates);
  const search = useLocationSearch(query);
  const resolution = useLocationResolution(coordinates);
  const saveLocation = useSavePropertyLocation(propertyId);
  const resolvedLocation =
    resolution.isForCurrentCoordinates &&
    resolution.data?.status === "resolved"
      ? resolution.data.location
      : null;

  const selectSearchResult = (location: GeocodingFeature) => {
    setQuery(getLocationLabel(location));
    setCoordinates(location.coordinates);
  };

  const handleSave = () => {
    if (!coordinates || !resolvedLocation || saveLocation.isPending) {
      return;
    }
    saveLocation.mutate(coordinates, {
      onSuccess: onSaved,
    });
  };

  return (
    <section className="flex flex-col gap-4" aria-label="Property location">
      <label className="flex flex-col gap-2 text-sm font-medium">
        Search for a location
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={
            query.trim().length >= 2 &&
            (search.isPending || (search.data?.locations.length ?? 0) > 0)
          }
          className="rounded-xl border border-border px-4 py-3 outline-none focus:border-[#195B68]"
          placeholder="Search a city or neighborhood"
        />
      </label>

      {search.isError && (
        <p className="text-sm text-destructive" role="alert">
          {search.error.message}
        </p>
      )}
      {search.isPending && query.trim().length >= 2 && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Searching locations...
        </p>
      )}
      {(search.data?.locations.length ?? 0) > 0 && (
        <ul className="max-h-48 overflow-y-auto rounded-xl border border-border">
          {search.data?.locations.map((location) => (
            <li key={location.id}>
              <button
                type="button"
                onClick={() => selectSearchResult(location)}
                className="w-full px-4 py-3 text-left text-sm hover:bg-muted"
              >
                {getLocationLabel(location)}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="h-72 overflow-hidden rounded-xl border border-border">
        <MapContainer
          center={
            coordinates
              ? [coordinates.latitude, coordinates.longitude]
              : [9.145, 40.489]
          }
          zoom={coordinates ? 14 : 6}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapViewport coordinates={coordinates} />
          <MapClickHandler onSelect={setCoordinates} />
          {coordinates && (
            <Marker
              position={[coordinates.latitude, coordinates.longitude]}
            />
          )}
        </MapContainer>
      </div>
      <p className="text-sm text-muted-foreground">
        Select a search result or click the map to place or move the marker.
      </p>

      {(resolution.isPending ||
        (coordinates !== null && !resolution.isForCurrentCoordinates)) && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Resolving the administrative city boundary...
        </p>
      )}
      {resolution.isForCurrentCoordinates && resolution.isError && (
        <p className="text-sm text-destructive" role="alert">
          {resolution.error.message}
        </p>
      )}
      {resolution.isForCurrentCoordinates &&
        resolution.data?.status === "unresolved" && (
        <p className="text-sm text-destructive" role="alert">
          The selected point could not be confidently assigned to a city.
          Choose another point or try again later.
        </p>
      )}
      {resolvedLocation && (
        <div className="rounded-xl border border-border p-4 text-sm">
          <p>
            <span className="font-medium">City:</span>{" "}
            {resolvedLocation.city}
          </p>
          <p>
            <span className="font-medium">Neighborhood:</span>{" "}
            {resolvedLocation.neighborhood || "Not identified"}
          </p>
          {resolvedLocation.district && (
            <p>
              <span className="font-medium">District:</span>{" "}
              {resolvedLocation.district}
            </p>
          )}
          <p>
            <span className="font-medium">Address:</span>{" "}
            {resolvedLocation.address}
          </p>
        </div>
      )}
      {saveLocation.isError && (
        <p className="text-sm text-destructive" role="alert">
          {saveLocation.error.message}
        </p>
      )}
      <button
        type="button"
        onClick={() => void handleSave()}
        disabled={!coordinates || !resolvedLocation || saveLocation.isPending}
        className="self-start rounded-xl bg-[#195B68] px-5 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saveLocation.isPending ? "Saving location..." : "Save location"}
      </button>
    </section>
  );
}
