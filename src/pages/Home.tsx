import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AlertCircle, ReceiptPoundSterling, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PropertyCollections,
  PropertySkeleton,
  usePropertiesQuery,
} from "@/feature/properties";
import DestinationCarousel from "@/feature/destinations/components/DestinationCarousel";
import RecentlyViewed from "@/feature/recently-viewed/components/RecentlyViewed";

const PROPERTY_GRID_ROWS_PER_BATCH = 5;

const PROPERTY_GRID_BREAKPOINTS = [
  { mediaQuery: "(min-width: 64rem)", columns: 7 },
  { mediaQuery: "(min-width: 48rem)", columns: 4 },
  { mediaQuery: "(min-width: 40rem)", columns: 3 },
] as const;

function getPropertiesPageSize(): number {
  if (typeof window === "undefined") {
    return 2 * PROPERTY_GRID_ROWS_PER_BATCH;
  }

  const breakpoint = PROPERTY_GRID_BREAKPOINTS.find(({ mediaQuery }) =>
    window.matchMedia(mediaQuery).matches,
  );
  const columns = breakpoint?.columns ?? 2;

  return columns * PROPERTY_GRID_ROWS_PER_BATCH;
}

function useResponsivePropertiesPageSize(): number {
  const [pageSize, setPageSize] = useState(getPropertiesPageSize);

  useEffect(() => {
    const mediaQueries = PROPERTY_GRID_BREAKPOINTS.map(({ mediaQuery }) =>
      window.matchMedia(mediaQuery),
    );
    const updatePageSize = () => setPageSize(getPropertiesPageSize());

    mediaQueries.forEach((mediaQuery) =>
      mediaQuery.addEventListener("change", updatePageSize),
    );

    return () => {
      mediaQueries.forEach((mediaQuery) =>
        mediaQuery.removeEventListener("change", updatePageSize),
      );
    };
  }, []);

  return pageSize;
}

export default function Home() {
  const paginationSentinelRef = useRef<HTMLDivElement>(null);
  const pageSize = useResponsivePropertiesPageSize();
  const {
    data,
    isPending,
    isError,
    isFetchNextPageError,
    error,
    refetch,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = usePropertiesQuery(pageSize);

  const properties = data?.pages.flatMap((page) => page.properties) ?? [];

  const loadNextPage = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage) return;

    void fetchNextPage({ cancelRefetch: false });
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  useEffect(() => {
    const handleScroll = () => {
      const sentinel = paginationSentinelRef.current;

      if (!sentinel || window.scrollY === 0) return;

      if (sentinel.getBoundingClientRect().top <= window.innerHeight + 240) {
        loadNextPage();
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [loadNextPage]);

  return (
    <main className="h-auto min-h-screen w-full bg-white max-w-[1600px] mx-auto px-0 py-4 sm:px-6 md:px-8 lg:px-12 text-black pt-14 sm:pt-52 md:pt-56">
      <Helmet>
        <title>Lokestays | Houses, Apartments & More</title>
        <meta
          name="description"
          content="Discover your perfect stay with Lokestays."
        />
      </Helmet>
      {isPending && (
        <PropertySkeleton />
      )}
      
      {isError && properties.length === 0 && (
        <main className="p-4 bg-[#ffffff] min-w-0 text-black text-center">
          <section className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
            <AlertCircle className="text-destructive size-10" />
            <div className="flex flex-col items-center text-center gap-2">
              <h2 className="text-[18px] leading-[24px] font-medium">Unable to load property</h2>
              <p className="text-[14px] leading-[20px] text-muted-foreground">
                {error instanceof Error
                  ? error.message
                  : "This property doesn't exist or something went wrong while loading it."}
              </p>
              <Button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
              >
                <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </section>
         </main>
      )}

      {!isPending && !isError && properties.length === 0 && (
        <main className="p-4 bg-[#ffffff] min-w-0 text-black text-center">
          <section className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
            <AlertCircle className="text-muted-foreground size-10" />
            <div className="flex flex-col items-center text-center gap-2">
              <h2 className="text-[18px] leading-[24px] font-medium">No properties available</h2>
              <p className="text-[14px] leading-[20px] text-muted-foreground">
                These properties don't exist or its no longer available
              </p>
            </div>
          </section>
        </main>
      )}

      {!isPending && properties.length > 0 && (
        <section className="flex flex-col">
          <RecentlyViewed />
         <div className="border-t border-border my-3 md:my-6 lg:my-12 w-screen relative left-1/2 -translate-x-1/2" />
          <div className="space-y-4 md:space-y-8 lg:space-y-12">
           <DestinationCarousel />
          <PropertyCollections
            properties={properties}
            onSelectProperty={() => undefined}
          />

          {hasNextPage && (
            <div
              ref={paginationSentinelRef}
              className="mt-8 flex min-h-8 justify-center"
              aria-live="polite"
            >
              {isFetchingNextPage && (
                <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <RefreshCw className="size-4 animate-spin" />
                  Loading more properties...
                </span>
              )}
              {isFetchNextPageError && (
                <p className="text-center text-sm text-destructive" role="alert">
                  {error instanceof Error
                    ? error.message
                    : "Unable to load more properties. Scroll to try again."}
                </p>
              )}
            </div>
          )}
          </div>
        </section>
      )}
    </main>
  );
}