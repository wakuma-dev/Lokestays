import { useMemo } from "react";
import { Marker } from "react-leaflet";
import { divIcon } from "leaflet";

import type { Properties } from "@/feature/properties/types/properties.types";

interface DestinationMapMarkerProps {
  property: Properties;
  isActive: boolean;
  onSelect: (property: Properties) => void;
}

export default function DestinationMapMarker({
  property,
  isActive,
  onSelect,
}: DestinationMapMarkerProps) {
  const markerIcon = useMemo(() => {
    const formattedPrice = new Intl.NumberFormat("en-ET", {
      maximumFractionDigits: 0,
    }).format(property.pricePerNight);

    return divIcon({
      className: "destination-price-marker",
      html: `
        <div class="destination-price-marker__pill ${
          isActive
            ? "destination-price-marker__pill--active"
            : ""
        }">
          ETB ${formattedPrice}
        </div>
      `,
      iconSize: [100, 38],
      iconAnchor: [50, 19],
    });
  }, [property.pricePerNight, isActive]);

  if (!property.location) return null;

  return (
    <Marker
      position={[
        property.location.latitude,
        property.location.longitude,
      ]}
      icon={markerIcon}
      eventHandlers={{
        click: () => onSelect(property),
      }}
      zIndexOffset={isActive ? 1000 : 0}
    />
  );
}