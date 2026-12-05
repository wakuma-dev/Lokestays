import { useMemo, useState } from "react";
import type { MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WishlistButton } from "@/feature/wishlist";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Properties } from "@/feature/properties/types/properties.types";
import { AspectRatio } from "@/components/ui/aspect-ratio";

interface DestinationCardProps {
  property: Properties;
  isGuestFavorite?: boolean;
  rating?: number;
  reviewCount?: number;
  dateLabel?: string;
  nights?: number;
  hasFreeCancellation?: boolean;
}

export default function DestinationCard({
  property,
  isGuestFavorite = false,
  rating,
  reviewCount,
  dateLabel,
  nights,
  hasFreeCancellation = false,
}: DestinationCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const photos = useMemo(
    () => [...property.photos].sort((a, b) => a.position - b.position),
    [property.photos],
  );

  const hasMultiplePhotos = photos.length > 1;
  const activePhoto = photos[activeIndex];

  const showNextPhoto = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    setActiveIndex((previous) => (previous + 1) % photos.length);
  };

  const showPreviousPhoto = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    setActiveIndex(
      (previous) => (previous - 1 + photos.length) % photos.length,
    );
  };

  const formattedPrice = new Intl.NumberFormat("en-ET").format(
    property.pricePerNight,
  );

  const city = property.location?.city ?? "Ethiopia";

  const title = `${property.structure || "Property"} in ${city}`;

  const formattedRating =
    typeof rating === "number" ? rating.toFixed(2) : null;

  return (
    <article className="group min-w-0 w-full">
      {/* Property image */}
      <div className="relative w-full">
        <Link
          to="/properties/$propertyId"
          params={{ propertyId: property.id }}
          className="block w-full"
          aria-label={`View ${title}`}
        >
          <AspectRatio
            ratio={4 / 3}
            className="relative w-full overflow-hidden rounded-[24px] bg-muted"
          >
            {activePhoto ? (
              <img
                src={activePhoto.url}
                alt={`${title} - image ${activeIndex + 1}`}
                className="h-full w-full object-cover transition-transform duration-300"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No images available
              </div>
            )}
          </AspectRatio>
        </Link>

        {/* Guest favorite badge */}
        {isGuestFavorite && (
          <Badge className="pointer-events-none absolute left-3 top-3 z-10 h-auto rounded-full border-0 bg-white px-4 py-2 text-[14px] font-semibold text-[#222222] shadow-sm hover:bg-white">
            Guest favorite
          </Badge>
        )}

           <div className="absolute inset-x-2 top-2 z-10 flex items-center justify-between">
                  <Badge
                    variant="secondary"
                    className="pointer-events-none h-auto px-4 py-2 text-[14px] leading-[20px] font-semibold"
                  >
                    Guest favorite
                  </Badge>
                  <WishlistButton
                    propertyId={property.id}
                  />
                </div>
        {/* Image navigation */}
        {hasMultiplePhotos && (
          <>
            {activeIndex > 0 && (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                aria-label="Previous image"
                onClick={showPreviousPhoto}
                className="absolute  cursor-pointer left-3 top-1/2 z-10 size-9 -translate-y-1/2 rounded-full bg-white text-[#222222] opacity-0 shadow-md transition-opacity hover:bg-white group-hover:opacity-100"
              >
                <ChevronLeft className="size-5" />
              </Button>
            )}

            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label="Next image"
              onClick={showNextPhoto}
              className="absolute cursor-pointer right-3 top-1/2 z-10 size-9 -translate-y-1/2 rounded-full bg-white text-[#222222] shadow-md opacity-100 transition-opacity hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="size-5" />
            </Button>

            {/* Image indicators */}
            <div className="pointer-events-none absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-[7px]">
              {photos.map((photo, index) => (
                <span
                  key={photo.id}
                  className={`h-[7px] rounded-full transition-all duration-200 ${
                    index === activeIndex
                      ? "w-5 bg-white"
                      : "w-[7px] bg-white/70"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Property information */}
      <div className="space-y-0.5 px-1 pt-3">
        {/* Title and rating */}
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h3 className="truncate text-[16px] font-semibold leading-[21px] text-[#222222]">
            {title}
          </h3>

          {formattedRating !== null && (
            <div className="flex shrink-0 items-center gap-1 text-[14px] text-[#222222]">
              <span aria-hidden="true">★</span>
              <span>{formattedRating}</span>
              {typeof reviewCount === "number" && (
                <span>({reviewCount})</span>
              )}
            </div>
          )}
        </div>

        {/* Address */}
        {property.location?.address && (
          <p className="truncate text-[16px] leading-[21px] text-[#717171]">
            {property.location.address}
          </p>
        )}

        {/* Bedroom information */}
        <p className="text-[16px] leading-[21px] text-[#717171]">
          {property.bedrooms} bedroom
          {property.bedrooms !== 1 ? "s" : ""} · {property.beds}{" "}
          {property.beds === 1 ? "bed" : "beds"} · {property.bathrooms}{" "}
          {property.bathrooms === 1 ? "bath" : "baths"}
        </p>

        {/* Date */}
        {dateLabel && (
          <p className="pt-0.5 text-[16px] leading-[21px] text-[#717171]">
            {dateLabel}
          </p>
        )}

        {/* Price */}
        <p className="pt-1 text-[16px] leading-[21px] text-[#222222]">
          <span className="font-semibold">ETB {formattedPrice}</span>
          {nights && nights > 0 && (
            <span className="font-normal">
              {" "}
              for {nights} {nights === 1 ? "night" : "nights"}
            </span>
          )}
          {!nights && <span className="font-normal"> / night</span>}
        </p>

        {/* Cancellation */}
        {hasFreeCancellation && (
          <p className="pt-1 text-[14px] leading-[19px] text-[#717171]">
            Free cancellation
          </p>
        )}
      </div>
    </article>
  );
}