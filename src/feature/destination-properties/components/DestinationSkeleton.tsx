import { Skeleton } from "@/components/ui/skeleton";

const DESKTOP_PROPERTY_COUNT = 4;
const MOBILE_PROPERTY_COUNT = 3;

function PropertyCardSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0 w-full">
      <Skeleton className="aspect-[4/3] w-full rounded-[24px]" />
      <div className="space-y-2 px-1 pt-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="mt-1 h-5 w-1/2" />
      </div>
    </div>
  );
}

function PropertyCardsSkeleton({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-2 gap-y-6 md:grid-cols-2 md:gap-x-3">
      {Array.from({ length: count }, (_, index) => (
        <PropertyCardSkeleton key={index} />
      ))}
    </div>
  );
}

function PaginationSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-2 py-5"
    >
      <Skeleton className="h-9 w-20 rounded-lg" />
      <Skeleton className="h-9 w-9 rounded-lg" />
      <Skeleton className="h-9 w-20 rounded-lg" />
    </div>
  );
}

function DesktopDestinationSkeleton() {
  return (
    <section className="hidden w-full flex-col-reverse gap-3 md:flex md:flex-row md:gap-5 lg:gap-10">
      <div className="flex w-full flex-col space-y-3 md:pt-4 md:space-y-5 lg:space-y-8">
        <div
          aria-hidden="true"
          className="flex w-full items-center justify-between"
        >
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-5 w-48" />
        </div>

        <PropertyCardsSkeleton count={DESKTOP_PROPERTY_COUNT} />
        <PaginationSkeleton />
      </div>

      <div className="sticky h-[300px] w-full md:top-55 lg:h-[550px]">
        <Skeleton
          aria-hidden="true"
          className="h-full w-full rounded-2xl"
        />
      </div>
    </section>
  );
}

function MobileDestinationSkeleton() {
  return (
    <section className="relative -mx-4 mt-[152px] md:hidden">
      <div className="relative z-0 isolate h-[50dvh] min-h-[280px]">
        <Skeleton aria-hidden="true" className="h-full w-full rounded-none" />
      </div>

      <div className="relative z-10 -mt-[22dvh] min-h-screen rounded-t-[30px] border-t border-gray-100 bg-white">
        <Skeleton
          aria-hidden="true"
          className="mx-auto mt-3 h-1 w-12 rounded-full"
        />

        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-3 pb-5 pt-1"
        >
          <Skeleton className="size-6 rounded-sm" />
          <Skeleton className="h-5 w-48" />
        </div>

        <div className="px-5 pb-[env(safe-area-inset-bottom)]">
          <PropertyCardsSkeleton count={MOBILE_PROPERTY_COUNT} />
          <PaginationSkeleton />
        </div>
      </div>
    </section>
  );
}

export default function DestinationSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading destination"
      className="w-full"
    >
      <DesktopDestinationSkeleton />
      <MobileDestinationSkeleton />
    </section>
  );
}
