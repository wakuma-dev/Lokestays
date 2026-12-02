import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
const SKELETON_COLLECTION_COUNT = 3;
const SKELETON_CARD_COUNT = 7;

const cardWidthClasses = `
  min-w-0 grow-0 shrink-0 snap-start
  basis-[calc(45.4545%_-_10.9091px)]
  sm:basis-[calc(25%_-_9px)]
  lg:basis-[calc(14.2857%_-_10.2857px)]
`;

function PropertySkeletonCollection() {
  const [isScrolled, setIsScrolled] = useState(false);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex w-full min-w-0 items-center justify-between gap-2.5 px-4 sm:justify-start sm:px-0">
          <Skeleton className="h-7 w-2/3 max-w-xs" />
          <Skeleton className="size-8 shrink-0 rounded-full" />
        </div>
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
        </div>
      </div>

      <div
        onScroll={(event) =>
          setIsScrolled(event.currentTarget.scrollLeft > 0)
        }
        className={`w-full min-w-0 snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          isScrolled ? "scroll-pl-0" : "scroll-pl-4 sm:scroll-pl-0"
        }`}
      >
        <div className="flex w-full gap-3 pb-3">
          <div
            aria-hidden="true"
            className={`-mr-3 shrink-0 ${
              isScrolled ? "w-0" : "w-4 sm:w-0"
            }`}
          />
          {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
            <div key={index} className={cardWidthClasses}>
              <div className="relative">
                <Skeleton className="aspect-square w-full rounded-2xl" />
                <div className="absolute inset-x-2 top-2 flex items-center justify-between">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="size-7 rounded-full" />
                </div>
              </div>
              <div className="mt-2 flex flex-col gap-0.5">
                <Skeleton className="h-4 w-4/5" />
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
    <div className="space-y-4" aria-busy="true" aria-label="Loading properties">
      {Array.from({ length: SKELETON_COLLECTION_COUNT }, (_, index) => (
        <PropertySkeletonCollection key={index} />
      ))}
    </div>
  );
}
