import { useEffect, useRef, useState } from "react";
import { useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import {
  ArrowLeft,
  Share2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { usePropertyQuery } from "@/feature/properties";
import ReservationPanel from "@/feature/properties/components/ReservationPanel";
import LocationHighlights from "@/feature/properties/components/LocationHighlights";
import { getPublicHostProfile } from "@/feature/profile/api/profile.api";
import BookingCard from "@/feature/properties/components/booking/BookingCard";
import BookingInfo from "@/feature/properties/components/booking/BookingInfo";
import { Button } from "@/components/ui/button";
import ProfileDetailsSkeleton from "./ProfileDetailsSkeleton";
import { WishlistButton } from "@/feature/wishlist";
import { useRecentlyViewedStore } from "@/feature/recently-viewed";

function formatAmenityName(amenity: string): string {
  return amenity
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getAmenityDescription(
  amenity: string,
  city: string | undefined,
): string | null {
  const normalizedAmenity = amenity.trim().toLowerCase().replace(/[-_]+/g, " ");
  const destination = city || "the area";

  if (normalizedAmenity === "hot tub") {
    return `A relaxing place to unwind after exploring ${destination}.`;
  }

  if (normalizedAmenity === "kitchen") {
    return "Prepare meals during your stay.";
  }

  if (normalizedAmenity === "indoor fireplace") {
    return "Settle in by the fireplace during your stay.";
  }

  if (normalizedAmenity === "waterfront") {
    return "Stay close to the water.";
  }

  if (normalizedAmenity === "air conditioning") {
    return "Keep comfortable indoors.";
  }

  return null;
}

export default function PropertyDetails() {
  const { propertyId } = useParams({
    from: "/_main/properties/$propertyId",
  });

  const {
    data: property,
    isPending,
    isError,
    error,
    isFetching,
    refetch,
  } = usePropertyQuery({ propertyId });

  const { data: hostProfile } = useQuery({
    queryKey: ["publicHostProfiles", property?.hostId],
    queryFn: () => getPublicHostProfile(property?.hostId ?? ""),
    enabled: Boolean(property?.hostId),
    staleTime: 1000 * 60 * 15,
    retry: false,
  });

  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  const galleryRef = useRef<HTMLDivElement>(null);

  // Recently Viewed: Zustand action
  const addRecentlyViewed = useRecentlyViewedStore(
    (state) => state.addRecentlyViewed,
  );

  const photos = property
    ? [...property.photos].sort(
        (first, second) => first.position - second.position,
      )
    : [];
  const coverImage = photos[0]?.url;

  useEffect(() => {
    if (!property?.id || !coverImage) return;

    addRecentlyViewed({
      propertyId: property.id,
      imageUrl: coverImage,
    });
  }, [property?.id, coverImage, addRecentlyViewed]);

  if (isPending) {
    return <ProfileDetailsSkeleton />;
  }

  if (isError) {
    return (
      <main className="min-w-0 bg-[#ffffff] p-4 text-center text-black">
        <section className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
          <AlertCircle className="size-10 text-destructive" />

          <div className="flex flex-col items-center gap-2 text-center">
            <h2 className="text-[18px] font-medium leading-[24px]">
              Unable to load property
            </h2>

            <p
              role="alert"
              className="text-[14px] leading-[20px] text-muted-foreground"
            >
              {error instanceof Error
                ? error.message
                : "This property doesn't exist or something went wrong while loading it."}
            </p>

            <Button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Try loading this property again"
            >
              <RefreshCw
                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
              />
              <span>Try again</span>
            </Button>
          </div>
        </section>
      </main>
    );
  }

  if (!property) {
    return (
      <main className="min-w-0 bg-[#ffffff] p-4 text-center text-black">
        <section className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
          <AlertCircle className="size-10 text-muted-foreground" />

          <div className="flex flex-col items-center gap-2 text-center">
            <h2 className="text-[18px] font-medium leading-[24px]">
              Property not found
            </h2>

            <p
              role="alert"
              className="text-[14px] leading-[20px] text-muted-foreground"
            >
              This property may no longer be available.
            </p>
          </div>
        </section>
      </main>
    );
  }

  const propertyType =
    property.structure?.trim() ||
    property.privacyType?.trim() ||
    "Stay";

  const city = property.location?.city;

  const title = city ? `${propertyType} in ${city}` : propertyType;

  const propertyAmenities = [
    ...new Map(
      [...property.amenities, ...property.roomAmenities].map((amenity) => [
        amenity.trim().toLowerCase(),
        amenity,
      ]),
    ).values(),
  ];

  const amenityHighlights = propertyAmenities
    .map((amenity) => ({
      name: formatAmenityName(amenity),
      description: getAmenityDescription(amenity, city),
    }))
    .filter(
      (highlight): highlight is { name: string; description: string } =>
        highlight.description !== null,
    )
    .slice(0, 3);

  const hasValidCoordinates =
    property.location !== null &&
    property.location !== undefined &&
    Number.isFinite(property.location.latitude) &&
    Number.isFinite(property.location.longitude) &&
    property.location.latitude >= -90 &&
    property.location.latitude <= 90 &&
    property.location.longitude >= -180 &&
    property.location.longitude <= 180;

  const handleGalleryScroll = () => {
    const gallery = galleryRef.current;

    if (!gallery || gallery.clientWidth === 0) {
      return;
    }

    const index = Math.round(
      gallery.scrollLeft / gallery.clientWidth,
    );

    setCurrentPhotoIndex(
      Math.min(Math.max(index, 0), photos.length - 1),
    );
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title,
          text: "Check out this property on Lokestays.",
          url: window.location.href,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
      }
    } catch (shareError: unknown) {
      if (
        shareError instanceof Error &&
        shareError.name !== "AbortError"
      ) {
        console.error("Unable to share property:", shareError);
      }
    }
  };

  const locationText = property.location
    ? [
        property.location.neighborhood,
        property.location.city,
        property.location.address,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl pb-8 sm:px-4 sm:pt-28 md:px-6 md:pt-36">
      <Helmet>
        <title>{title} | Lokestays</title>
        <meta name="description" content="" />
      </Helmet>

      <div className="hidden sm:flex items-center justify-between w-full">
        <h1 className="text-[26px] font-medium leading-[30px] tracking-tight text-[#222222]">
          {title}
        </h1>
        <div className="flex items-center justify-center text-center rounded-xl p-0 transition-colors hover:bg-[#ebebeb]">
          <WishlistButton
            propertyId={property.id}
            className="text-[#222222] bg-white hover:text-red-500"
          />
        </div>
      </div>

      {/* Mobile photo gallery */}
      {photos.length > 0 && (
        <section className="relative mt-0 sm:hidden">
          <div
            ref={galleryRef}
            onScroll={handleGalleryScroll}
            className="
              flex w-full
              snap-x snap-mandatory
              overflow-x-auto
              [scrollbar-width:none]
              [&::-webkit-scrollbar]:hidden
            "
          >
            {photos.map((photo, index) => (
              <div
                key={photo.id}
                className="w-full shrink-0 snap-center"
              >
                <img
                  src={photo.url}
                  alt={`${title} - Photo ${index + 1}`}
                  draggable={false}
                  className="aspect-[1.12] w-full object-cover"
                />
              </div>
            ))}
          </div>

          {/* Back, share and favorite controls */}
          <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => window.history.back()}
              aria-label="Go back"
              className="flex size-12 items-center justify-center rounded-full bg-white/75 backdrop-blur-md"
            >
              <ArrowLeft className="size-6" />
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share property"
                className="flex size-12 items-center justify-center rounded-full bg-white/75 backdrop-blur-md"
              >
                <Share2 className="size-5" />
              </button>
              <div className="flex items-center justify-center gap-1 rounded-xl px-3 py-2 transition-colors hover:bg-[#ebebeb]">
                <WishlistButton
                  propertyId={property.id}
                  className="text-[#222222] hover:text-red-500"
                />
              </div>
            </div>
          </div>

          {/* Photo counter */}
          <div className="absolute bottom-5 right-4 rounded-md bg-black/60 px-3 py-1 text-sm font-semibold text-white">
            {currentPhotoIndex + 1} / {photos.length}
          </div>
        </section>
      )}

      {/* Desktop photo collage */}
      {photos.length > 0 && (
        <section className="mt-4 hidden h-[400px] gap-2 sm:grid sm:grid-cols-4 sm:grid-rows-2">
          {photos.slice(0, 5).map((photo, index) => (
            <img
              key={photo.id}
              src={photo.url}
              alt={`${title} - Photo ${index + 1}`}
              className={`h-full min-h-0 w-full object-cover ${
                index === 0
                  ? "col-span-2 row-span-2 aspect-[4/3] rounded-l-xl sm:aspect-auto"
                  : index === 4
                    ? "aspect-[4/3] rounded-br-xl"
                    : index === 2
                      ? "aspect-[4/3] rounded-tr-xl"
                      : "aspect-[4/3]"
              }`}
            />
          ))}
        </section>
      )}

      {/* Mobile property information */}
      <section className="relative z-10 -mt-6 rounded-t-[28px] px-5 pb-8 pt-8 sm:hidden">
        <h1 className="text-center text-2xl font-semibold leading-tight tracking-tight text-[#222222]">
          {title}
        </h1>

        {locationText && (
          <p className="mt-5 text-center text-muted-foreground">
            {locationText}
          </p>
        )}
      </section>

      {/* Mobile booking card */}
      <section className="px-5 pb-6 sm:hidden">
        <BookingCard
          pricePerNight={property.pricePerNight}
          guestCapacity={property.guestCapacity}
        />
      </section>

      {/* Desktop property information */}
      <div className="mt-6 hidden grid-cols-3 gap-3 sm:grid">

        {/* Left column */}
        <section className="col-span-2 flex w-full flex-col gap-0.5">
          <div className="flex flex-col items-start -space-y-0.5">
            <h2 className="text-[22px] font-medium leading-[26px] tracking-normal text-[#222222]">
              Entire rental unit in {property.location?.city}
            </h2>

            <span className="text-[16px] font-normal leading-[20px] tracking-normal text-[#222222]">
              {property.guestCapacity} guests{" "}
              {property.bedrooms} bedrooms{" "}
              {property.bedrooms} beds{" "}
              {property.bathrooms} baths
            </span>
          </div>

          <div className="my-6 border-t border-border" />

          {hasValidCoordinates && property.location && (
            <LocationHighlights
              coordinates={{
                latitude: property.location.latitude,
                longitude: property.location.longitude,
              }}
              neighborhood={property.location.neighborhood ?? undefined}
              city={property.location.city}
            />
          )}
          <BookingInfo
            fullName={property.host?.fullName ?? hostProfile?.fullName}
            userId={property.host?.id ?? hostProfile?.uid ?? property.hostId}
          />
        </section>

        {/* Right column */}
        <section className="flex flex-col gap-5">
          <div className="flex items-center justify-center rounded-xl bg-white p-4 shadow-[0_0_16px_rgba(0,0,0,0.08)]">
            <h3 className="text-[16px] font-medium leading-[18px] text-[#222222]">
              Add night with special offer
            </h3>
          </div>

          <BookingCard
            pricePerNight={property.pricePerNight}
            guestCapacity={property.guestCapacity}
          />
        </section>
      </div>

      {/* Host and reservation information */}
      <section className="mt-8 space-y-8 border-t border-border pt-6">
        <section className="space-y-2 sm:hidden">
          <BookingInfo
            fullName={property.host?.fullName ?? hostProfile?.fullName}
            userId={property.host?.id ?? hostProfile?.uid ?? property.hostId}
            description={
              hostProfile
                ? `Joined Lokestays ${hostProfile.joinedAt
                    .toDate()
                    .toLocaleDateString("en", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}`
                : "Host profile details are not available yet."
            }
          />
        </section>

        <ReservationPanel
          propertyId={property.id}
          hostId={property.hostId}
          guestCapacity={property.guestCapacity}
          pricePerNight={property.pricePerNight}
          paymentProvider={property.paymentProvider}
          paymentAccount={property.paymentAccount}
        />

        {/* Amenity highlights */}
        {amenityHighlights.length > 0 && (
          <div className="space-y-5">
            {amenityHighlights.map((highlight) => (
              <article key={highlight.name}>
                <h2 className="text-base font-medium text-[#222222]">
                  {highlight.name}
                </h2>

                <p className="mt-1 text-sm text-[#6c6c6c]">
                  {highlight.description}
                </p>
              </article>
            ))}
          </div>
        )}

        {/* Property amenities */}
        {propertyAmenities.length > 0 && (
          <div className="w-full flex flex-col gap-2 px-4 lg:px-0">
            <h2 className="text-[22px] leading-[26px] font-medium text-[#222222]">
              What this place offers
            </h2>

            <ul className="flex flex-wrap gap-2">
              {propertyAmenities.map((amenity) => (
                <li
                  key={amenity}
                  className="rounded-full text-[#6c6c6c] bg-muted px-4 py-1.5 text-[12px] leading-[16px]"
                >
                  {formatAmenityName(amenity)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
