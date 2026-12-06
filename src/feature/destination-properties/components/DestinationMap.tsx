import { useRef, useState } from "react";
import type { RefObject } from "react";

import {
  MapContainer,
  TileLayer,
  useMap,
} from "react-leaflet";

import {
  Expand,
  X,
  Plus,
  Minus,
} from "lucide-react";

import type { Properties } from "@/feature/properties/types/properties.types";

import DestinationMapMarker from "./DestinationMapMarker";
import DestinationCard from "./DestinationCard";

interface DestinationMapProps {
  properties: Properties[];
}

interface MapControlsProps {
  containerRef: RefObject<HTMLDivElement | null>;
}

function MapControls({ containerRef }: MapControlsProps) {
  const map = useMap();

  const handleFullscreen = async () => {
    const container = containerRef.current;

    if (!container) return;

    try {
      if (document.fullscreenElement === container) {
        await document.exitFullscreen();
      } else if (!document.fullscreenElement) {
        await container.requestFullscreen();
      }

      requestAnimationFrame(() => map.invalidateSize());
    } catch (error) {
      console.error("Unable to toggle fullscreen:", error);
    }
  };

  return (
    <div className="absolute right-3 top-3 z-[1000] hidden flex-col gap-2 md:flex">
      <button
        type="button"
        onClick={handleFullscreen}
        aria-label="Toggle fullscreen"
        className="flex size-11 items-center justify-center rounded-full bg-white shadow-md transition hover:bg-gray-100"
      >
        <Expand className="size-5" />
      </button>

      <div className="overflow-hidden rounded-full bg-white shadow-md">
        <button
          type="button"
          onClick={() => map.zoomIn()}
          aria-label="Zoom in"
          className="flex size-11 items-center justify-center border-b border-gray-200 transition hover:bg-gray-100"
        >
          <Plus className="size-5" />
        </button>

        <button
          type="button"
          onClick={() => map.zoomOut()}
          aria-label="Zoom out"
          className="flex size-11 items-center justify-center transition hover:bg-gray-100"
        >
          <Minus className="size-5" />
        </button>
      </div>
    </div>
  );
}

export default function DestinationMap({
  properties,
}: DestinationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [selectedProperty, setSelectedProperty] =
    useState<Properties | null>(null);

  const validProperties = properties.filter(
    (property) =>
      property.location !== null &&
      Number.isFinite(property.location.latitude) &&
      Number.isFinite(property.location.longitude),
  );
  const firstLocation = validProperties[0]?.location;
  const center: [number, number] = firstLocation
    ? [firstLocation.latitude, firstLocation.longitude]
    : [9.03, 38.74];

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden border-0 md:rounded-2xl md:border md:border-border"
    >
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom
        dragging
        touchZoom
        doubleClickZoom
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {validProperties.map((property) => (
          <DestinationMapMarker
            key={property.id}
            property={property}
            isActive={selectedProperty?.id === property.id}
            onSelect={setSelectedProperty}
          />
        ))}

        <MapControls containerRef={containerRef} />
      </MapContainer>

      {/* Floating property preview */}
      {selectedProperty && (
        <div className="absolute right-12 top-8 z-[1100] hidden w-[410px] max-w-[calc(100%-32px)] overflow-hidden rounded-2xl bg-white shadow-xl md:block">
          <button
            type="button"
            onClick={() => setSelectedProperty(null)}
            aria-label="Close property preview"
            className="absolute right-3 top-3 z-30 flex size-9 items-center justify-center rounded-full bg-white shadow-md transition hover:bg-gray-100"
          >
            <X className="size-5" />
          </button>

          <DestinationCard
            property={selectedProperty}
          />
        </div>
      )}
    </div>
  );
}