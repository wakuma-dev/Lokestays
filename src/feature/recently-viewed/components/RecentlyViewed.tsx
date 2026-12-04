import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, History } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Skeleton } from "@/components/ui/skeleton";
import { useRecentlyViewedPropertiesQuery } from "@/feature/properties/queries/propertyQuery";
import { useRecentlyViewed } from "../hooks/use-recently-viewed";

export default function RecentlyViewed() {
  const { recentlyViewed, hasRecentlyViewed } = useRecentlyViewed();
  const {
    data: properties = [],
    isPending,
    isError,
  } = useRecentlyViewedPropertiesQuery(
    recentlyViewed.map(({ propertyId }) => propertyId),
  );
  const latestProperty = properties[0];
  const recentPhotoCards = properties
    .slice(0, 3)
    .flatMap((property) => {
      const coverPhoto = [...property.photos].sort(
        (first, second) => first.position - second.position,
      )[0];

      return coverPhoto
        ? [{ propertyId: property.id, url: coverPhoto.url }]
        : [];
    })
    .reverse();
  const latestPropertyType =
    latestProperty?.structure?.trim() ||
    latestProperty?.privacyType?.trim() ||
    "Stay";
  const latestPropertyTitle = latestProperty?.location?.city
    ? `${latestPropertyType} in ${latestProperty.location.city}`
    : latestPropertyType;

  if (!hasRecentlyViewed) {
    return null;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.section
        key="recently-viewed"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full space-y-3"
      >
        {isPending && (
          <div className="mx-auto w-full max-w-md">
            <div className="flex h-[72px] items-center gap-3 rounded-xl border border-border p-2">
              <Skeleton className="size-14 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
              <Skeleton className="size-4 shrink-0 rounded-full" />
            </div>
          </div>
        )}

        {isError && (
          <div
            role="alert"
            className="mx-auto max-w-md rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-muted-foreground"
          >
            We couldn&apos;t load your recently viewed properties. Please try
            again later.
          </div>
        )}

        {!isPending && !isError && latestProperty && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="mx-auto w-full max-w-md px-4"
          >
            <Link
              to="/properties/$propertyId"
              params={{ propertyId: latestProperty.id }}
              aria-label={`Continue viewing ${latestPropertyTitle}`}
              className="group flex h-[72px] items-center gap-3 rounded-xl border border-border p-2 transition-colors hover:bg-muted/50"
            >
              <div
                className="relative h-14 w-16 shrink-0"
                aria-hidden="true"
              >
                {recentPhotoCards.length > 0 ? (
                  recentPhotoCards.map((photo, index) => (
                    <div
                      key={photo.propertyId}
                      className={`absolute h-10 w-9 overflow-hidden rounded-md border-2 border-background shadow-sm ${
                        index === 0
                          ? "left-0 top-3 -rotate-12"
                          : index === 1
                            ? "left-3 top-1 rotate-[-4deg]"
                            : "left-6 top-3 rotate-12"
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))
                ) : (
                  <div className="size-14 rounded-lg bg-muted" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#222222]">
                  Continue your search
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {latestPropertyTitle}
                </p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        )}

        {!isPending && !isError && !latestProperty && (
          <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-center">
            <History className="size-4 shrink-0 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              No recently viewed properties are available.
            </p>
          </div>
        )}
      </motion.section>
    </AnimatePresence>
  );
}
