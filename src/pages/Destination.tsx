import { useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams } from "@tanstack/react-router";
import { AlertCircle, RefreshCw, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DestinationGrid,
    DestinationHeader,
    DestinationMap,
    DestinationPagination,
    useDestinationFiltersStore,
    useDestinationPagination,
    useDestinationProperties,
} from "@/feature/destination-properties";
export default function Destination(){
    const { slug } = useParams({
        from: "/_main/destinations/$slug"
    });
    const destinationName = slug.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
    const destination = destinationName;
    const [isMobileSheetExpanded, setIsMobileSheetExpanded] = useState(false);
    const sheetTouchStartY = useRef<number | null>(null);
    const filters = useDestinationFiltersStore((state) => state.filters);
    const pagination = useDestinationPagination(destination);
    const propertiesQuery = useDestinationProperties({
    destination,
    cursor: pagination.cursor,
    });
    const visibleProperties = useMemo(() => {
      const properties = propertiesQuery.data?.properties ?? [];
      const normalize = (value: string) =>
        value.toLowerCase().replace(/[^a-z0-9]/g, "");

      return properties.filter((property) => {
        const propertyAmenities = [
          ...property.amenities,
          ...property.roomAmenities,
        ].map(normalize);

        const hasAmenities = filters.amenities.every((amenity) =>
          propertyAmenities.some((value) =>
            value.includes(normalize(amenity)),
          ),
        );
        const hasEnoughBedrooms =
          filters.minBedrooms === null ||
          property.bedrooms >= filters.minBedrooms;
        const isGuestFavorite =
          !filters.guestFavorite || property.isGuestFavorite === true;

        return hasAmenities && hasEnoughBedrooms && isGuestFavorite;
      });
    }, [propertiesQuery.data?.properties, filters]);
   const handlePageChange = (page: number) => {
    if (propertiesQuery.isFetching || propertiesQuery.isPlaceholderData ) {
      return;
    }

    if (page === pagination.currentPage + 1) {
      pagination.goToNextPage(
        propertiesQuery.data?.lastDocument ?? null,
        propertiesQuery.data?.hasMore ?? false,
      );

      return;
    }

    pagination.goToPage(page);
  };

    return(
    <main className="mx-auto min-h-screen h-auto w-full max-w-[1600px] bg-white px-4 py-4 sm:px-6 md:px-8 md:pt-36 lg:px-12 lg:pt-50">
        <Helmet>
            <title>Lokestays | {destinationName} - Vacation Rentals & Places to stay</title>
            <meta name="description"
                  content={`Discover available homes and apartments in ${destinationName} on Lokestays.`}
                  />
        </Helmet>
        {propertiesQuery.isPending && (
            <p className="pt-[130px] text-center text-sm text-muted-foreground md:pt-0">
              Loading stays...
            </p>
        )}
        {propertiesQuery.isError && (
            <section className="flex min-h-[50vh] flex-col items-center justify-center gap-3.5 pt-[110px] md:pt-0">
                <AlertCircle className="size-10 text-destructive" />
                <div className="flex flex-col items-center text-center gap-2">
                     <h2 className="text-[18px] text-[#222222] font-medium tracking-tight leading-[24px]">
                      Unable to load property
                      </h2>
                 <p role="alert"
                    aria-live="assertive"
                    className="text-[14px] leading-[20px] font-normal tracking-normal text-muted-foreground">
                   {propertiesQuery.error instanceof Error ? propertiesQuery.error.message : "This property doesn't exist or something went wrong while loading it."}
                     </p>
                  <Button type="button"
                          onClick={() => void propertiesQuery.refetch()}
                          disabled={propertiesQuery.isFetching}
                          aria-label="Try loading this properties again">
                 <RefreshCw className={`size-4 ${propertiesQuery.isFetching ? "animate-spin" : ""}`} />
              <span>Try again</span>
            </Button>
                </div>
            </section>
           )}
       {propertiesQuery.isSuccess && 
         propertiesQuery.data.properties.length === 0 && (
            <section className="hidden min-h-[50vh] flex-col items-center justify-center gap-2 text-center md:flex">
               <h3 className="text-[18px] text-[#222222] font-medium tracking-tight leading-[24px]">No properties found</h3>
               <p className="text-[14px] leading-[20px] text-muted-foreground font-normal tracking-normal">There are currently no approved properties in {destination}.</p>
            </section>
         )
         }
         {propertiesQuery.isSuccess && 
          propertiesQuery.data.properties.length > 0 && (
            <section className="hidden w-full flex-col-reverse gap-3 md:flex md:flex-row md:gap-5 lg:gap-10">
                <div className="w-full md:pt-4 flex flex-col space-y-3 md:space-y-5 lg:space-y-8">
                <DestinationHeader destination={destination} />
                {visibleProperties.length > 0 ? (
                  <DestinationGrid properties={visibleProperties} />
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No properties on this page match your filters.
                  </p>
                )}
                 <DestinationPagination
                  currentPage={pagination.currentPage}
                  canGoPrevious={pagination.currentPage > 1}
                  canGoNext={propertiesQuery.data?.hasMore ?? false}
                  onPageChange={handlePageChange}
                />
                </div>
                <div className="sticky md:top-55 w-full h-[300px] lg:h-[550px]">
                    <DestinationMap
                      properties={visibleProperties}
                    />
                </div>
            </section>
          )
         }
        {propertiesQuery.isSuccess &&
          propertiesQuery.data.properties.length === 0 && (
            <section className="fixed inset-x-0 bottom-0 top-[168px] flex flex-col items-center justify-center gap-2 px-6 text-center md:hidden">
              <h3 className="text-lg font-semibold text-[#222222]">
                No properties found
              </h3>
              <p className="text-sm text-muted-foreground">
                There are currently no approved properties in {destination}.
              </p>
            </section>
          )}
        {propertiesQuery.isSuccess &&
          propertiesQuery.data.properties.length > 0 && (
            <section className="fixed inset-x-0 bottom-0 top-[168px] z-0 overflow-hidden md:hidden">
              <div className="absolute inset-x-0 top-0 h-[62%]">
                <DestinationMap properties={visibleProperties} />
              </div>

              <div
                className={`absolute inset-x-0 bottom-0 z-10 overflow-y-auto overscroll-contain rounded-t-[30px] border-t border-gray-100 bg-white shadow-[0_-8px_24px_rgba(0,0,0,0.12)] transition-[height] duration-300 ${
                  isMobileSheetExpanded
                    ? "h-full"
                    : "h-[32dvh] min-h-[250px] max-h-[45dvh]"
                }`}
                onScroll={(event) => {
                  const sheet = event.currentTarget;

                  if (!isMobileSheetExpanded && sheet.scrollTop > 0) {
                    sheet.scrollTop = 0;
                    setIsMobileSheetExpanded(true);
                  }
                }}
                onTouchStart={(event) => {
                  sheetTouchStartY.current = event.touches[0]?.clientY ?? null;
                }}
                onTouchEnd={(event) => {
                  const startY = sheetTouchStartY.current;
                  const endY = event.changedTouches[0]?.clientY;
                  sheetTouchStartY.current = null;

                  if (startY === null || endY === undefined) return;

                  const distance = endY - startY;
                  if (distance < -50) {
                    setIsMobileSheetExpanded(true);
                  } else if (
                    distance > 50 &&
                    event.currentTarget.scrollTop === 0
                  ) {
                    setIsMobileSheetExpanded(false);
                  }
                }}
              >
                <button
                  type="button"
                  aria-label={
                    isMobileSheetExpanded
                      ? "Collapse property list"
                      : "Expand property list"
                  }
                  aria-expanded={isMobileSheetExpanded}
                  onClick={() =>
                    setIsMobileSheetExpanded((expanded) => !expanded)
                  }
                  className={`flex w-full items-center justify-center ${
                    isMobileSheetExpanded ? "h-3" : "h-8"
                  }`}
                >
                  <span
                    className={`h-1 w-12 rounded-full bg-gray-300 ${
                      isMobileSheetExpanded ? "invisible" : ""
                    }`}
                  />
                </button>

                <div className="flex items-center justify-center gap-3 pb-5 pt-1">
                  <Tag className="size-6 fill-[#E41D59] text-[#E41D59]" />
                  <p className="text-[16px] font-semibold text-[#222222]">
                    Prices include all fees
                  </p>
                </div>

                {visibleProperties.length > 0 ? (
                  <div className="px-5 pb-[env(safe-area-inset-bottom)]">
                    <DestinationGrid properties={visibleProperties} />
                    <div className="py-5">
                      <DestinationPagination
                        currentPage={pagination.currentPage}
                        canGoPrevious={pagination.currentPage > 1}
                        canGoNext={propertiesQuery.data.hasMore}
                        onPageChange={handlePageChange}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="px-6 py-8 text-center text-sm text-muted-foreground">
                    No properties on this page match your filters.
                  </p>
                )}
              </div>
            </section>
          )}
      </main>
    )
}