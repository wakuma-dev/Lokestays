import { Skeleton } from "@/components/ui/skeleton";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { destinations } from "@/feature/destinations/data/destinations";

const SKELETON_COLLECTION_COUNT = 3;
const SKELETON_PROPERTY_COUNT = 7;

const propertyCardWidthClasses = `
  min-w-0 grow-0 shrink-0 snap-start
  basis-[calc(45.4545%_-_10.9091px)]
  sm:basis-[calc(25%_-_9px)]
  lg:basis-[calc(14.2857%_-_10.2857px)]
`;

function DestinationCarouselSkeleton() {
  return (
    <section className="w-full flex flex-col items-start space-y-3">
      <div className="w-full flex items-center justify-between px-4 md:px-0">
        <Skeleton className="h-6 w-2/3 max-w-xs" />
        <div className="hidden sm:flex gap-2">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
        </div>
      </div>
      <div className="grid w-full grid-flow-col grid-rows-1 auto-cols-[100px] pl-4 pr-4 md:pl-0 md:pr-0 mx-auto max-w-[1600px] gap-2.5 md:auto-cols-[calc(16.666667%_-_11.667px)] md:gap-3.5 lg:auto-cols-[calc(10%_-_12.6px)] overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {destinations.map((destination) => (
          <div key={destination.slug} className="group w-full">
            <div className="flex flex-col gap-2">
              <AspectRatio
                ratio={1}
                className="w-full overflow-hidden rounded-xl"
              >
                <Skeleton className="h-full w-full rounded-none" />
              </AspectRatio>
            
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-3/5" />
              </div>
              </div>
        ))}
      </div>
    </section>
  );
}

function PropertyCollectionSkeleton() {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex w-full min-w-0 items-center justify-between gap-2 px-4 sm:justify-start sm:px-0">
          <Skeleton className="h-6 w-2/3 max-w-xs" />
          <Skeleton className="size-8 shrink-0 rounded-full" />
        </div>
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
        </div>
      </div>

      <div className="w-full min-w-0 snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-pl-4 sm:scroll-pl-0">
        <div className="flex w-full gap-3 pb-3">
          <div aria-hidden="true" className="-mr-3 w-4 shrink-0 sm:w-0" />
          {Array.from({ length: SKELETON_PROPERTY_COUNT }, (_, index) => (
            <div key={index} className={propertyCardWidthClasses}>
              <div className="relative">
                <Skeleton className="aspect-square w-full rounded-2xl" />
                <div className="absolute inset-x-2 top-2 flex items-center justify-between">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="size-7 rounded-full" />
                </div>
              </div>
              <div className="mt-2 flex flex-col gap-0.5">
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function PropertySkeleton() {
  return (
    <section className="flex flex-col" aria-busy="true" aria-label="Loading properties">
      <div className="border-t border-border my-3 md:my-6 lg:my-12 w-screen relative left-1/2 -translate-x-1/2" />
      <div className="space-y-4 md:space-y-8 lg:space-y-12">
        <DestinationCarouselSkeleton />
        <div className="space-y-4">
        {Array.from({ length: SKELETON_COLLECTION_COUNT }, (_, index) => (
          <PropertyCollectionSkeleton key={index} />
        ))}
        </div>
      </div>
    </section>
  );
}
