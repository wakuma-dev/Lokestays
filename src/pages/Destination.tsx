import { Helmet } from "react-helmet-async";
import { useParams } from "@tanstack/react-router";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DestinationGrid,
    DestinationHeader,
    DestinationPagination,
    useDestinationPagination,
    useDestinationProperties,
} from "@/feature/destination-properties";
export default function Destination(){
    const { slug } = useParams({
        from: "/_main/destinations/$slug"
    });
    const destinationName = slug.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
    const destination = destinationName;
    const pagination = useDestinationPagination(destination);
    const propertiesQuery = useDestinationProperties({
    destination,
    cursor: pagination.cursor,
    });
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
    <main className="w-full max-w-[1600px] px-4 sm:px-6 md:px-8 lg:px-12 py-4 md:pt-36 mx-auto min-h-screen h-auto bg-white">
        <Helmet>
            <title>Lokestays | {destinationName} - Vacation Rentals & Places to stay</title>
            <meta name="description"
                  content={`Discover available homes and apartments in ${destinationName} on Lokestays.`}
                  />
        </Helmet>
        {propertiesQuery.isPending && (
            <p>loading...</p>
        )}
        {propertiesQuery.isError && (
            <section className="min-h-[50vh] flex flex-col items-center justify-center gap-3.5">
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
            <section className="min-h-[50vh] flex flex-col items-center justify-center text-center gap-2">
               <h3 className="text-[18px] text-[#222222] font-medium tracking-tight leading-[24px]">No properties found</h3>
               <p className="text-[14px] leading-[20px] text-muted-foreground font-normal tracking-normal">There are currently no approved properties in {destination}.</p>
            </section>
         )
         }
         {propertiesQuery.isSuccess && 
          propertiesQuery.data.properties.length > 0 && (
            <section className="w-full flex flex-col-reverse md:flex-row gap-3 md:gap-5">
                <div className="w-full flex flex-col space-y-3 md:space-y-5 lg:space-y-8">
                <DestinationHeader destination={destination} />
                <DestinationGrid properties={propertiesQuery.data.properties} />
                 <DestinationPagination
                  currentPage={pagination.currentPage}
                  canGoPrevious={pagination.currentPage > 1}
                  canGoNext={propertiesQuery.data?.hasMore ?? false}
                  onPageChange={handlePageChange}
                />
                </div>
                <div className="w-full bg-black">
                    abebe
                </div>
            </section>
          )
         }
      </main>
    )
}