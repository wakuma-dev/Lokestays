import type { Properties } from "../schema/propertiesSchema";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Badge } from "@/components/ui/badge";
import { Link } from "@tanstack/react-router";
import { WishlistButton } from "@/feature/wishlist";
interface PropertyCardProps {
  property: Properties;
  onSelect?: (propertyId: string) => void;
}

const currencyFormatter = new Intl.NumberFormat("en-ET", {
  style: "currency",
  currency: "ETB",
  maximumFractionDigits: 0,
});

export default function PropertyCard({
  property,
  onSelect,
}: PropertyCardProps) {
  const coverPhoto = [...property.photos].sort(
    (first, second) => first.position - second.position,
  )[0];

  const location = property.location
    ? [
        property.location.neighborhood,
        property.location.city,
      ]
        .filter(Boolean)
        .join(", ")
    : "Location unavailable";

  const propertyType =
    property.structure?.trim() ||
    property.privacyType?.trim() ||
    "Stay";

  const city = property.location?.city;
  const title = city
    ? `${propertyType} in ${city}`
    : propertyType;

  return (
    <article className="group w-full min-w-0">
      <div className="relative">
        <Link
          to="/properties/$propertyId"
          params={{ propertyId: property.id }}
          onClick={() => onSelect?.(property.id)}
          aria-label={`View ${title}, ${location}`}
          className="block w-full"
        >
          <AspectRatio
            ratio={1}
            className="w-full overflow-hidden rounded-2xl bg-muted"
          >
            {coverPhoto ? (
              <img
                src={coverPhoto.url}
                alt={title}
                loading="lazy"
                decoding="async"
                className="relative z-[1] h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                No image available
              </div>
            )}
          </AspectRatio>
        </Link>
        <div className="absolute inset-x-2 top-2 z-10 flex items-center justify-between">
          <Badge
            variant="secondary"
            className="pointer-events-none h-auto px-2 py-1 text-[12px] leading-[16px] font-semibold"
          >
            Approved
          </Badge>
          <WishlistButton
            propertyId={property.id}
          />
        </div>
      </div>

      <Link
        to="/properties/$propertyId"
        params={{ propertyId: property.id }}
        onClick={() => onSelect?.(property.id)}
        className="mt-2 flex min-w-0 flex-col gap-0.5"
      >
        <h3 className="truncate text-[14px] leading-[20px] font-medium text-[#222222]">
          {propertyType} in { property.location?.city}
        </h3>
        <p className="text-[12px] leading-[16px] text-[#6c6c6c] font-normal">
          <span className="racking-tighter">
            {currencyFormatter.format(property.pricePerNight)}
          </span>{" "}
          <span className="tracking-normal">per night</span>
        </p>
      </Link>
    </article>
  );
}