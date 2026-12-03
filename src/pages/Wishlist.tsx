import { Helmet } from "react-helmet-async";
import { useAuthStore } from "@/feature/auth"
import {
  useWishlistQuery,
  useWishlistPropertiesQuery,
  WishlistSkeleton
} from "@/feature/wishlist";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";

export default function Wishlist() {
  const user = useAuthStore((state) => state.user);
  // 1. Retrieve the user's wishlist records.
  const {
    data: wishlists = [],
    isPending: isWishlistPending,
    isError: isWishlistError,
    error: wishlistError,
  } = useWishlistQuery(user?.uid ?? "");
   // 2. Extract property IDs.
  const propertyIds = [...new Set(wishlists.map((wishlist) => wishlist.propertyId))]
   wishlists.map(
    (wishlist) => wishlist.propertyId,
  );

 const wishlistCount = propertyIds.length;
  const {
    data: properties = [],
    isPending: isPropertiesPending,
    isError: isPropertiesError,
    error: propertiesError,
    refetch,
    isFetching,
  } = useWishlistPropertiesQuery(propertyIds);


  const isPending = isWishlistPending || (
    wishlists.length > 0 && isPropertiesPending
  );

  const isError = isWishlistError || isPropertiesError;
  const error = wishlistError ?? propertiesError;
  if(isPending){
    return <WishlistSkeleton key={wishlistCount} count={wishlistCount} />
  }
  return (
    <main className="min-h-screen h-auto w-full max-w-7xl mx-auto  bg-white p-4 sm:pt-32 md:pt-36 sm:px-6 md:px-8 lg:px-12">
      <Helmet>
        <title>Your Wishlist | Lokestays</title>
        <meta
          name="description"
          content="Explore your favorite properties on Lokestays."
        />
      </Helmet>
    <section className="flex flex-col gap-2">
        <h1 className="text-[26px] leading-[30px] capitalize text-[#222222] font-semibold">
          wishlists
        </h1>
        <div className="border-b border-border w-full" />
   

        {isError && (
          <section className="min-h-[50vh] flex flex-col items-center justify-center gap-2.5">
          <AlertCircle className="size-10 text-destructive" />
          <div className="flex flex-col items-center gap-1 text-center">
            <h2 className="text-[18px] font-medium leading-[24px]">
              Unable to load property
            </h2>
            <p role="alert"
               className="text-[14px] leading-[20px] text-muted-foreground">
              {error instanceof Error
                ? error.message
                : "This property doesn't exist or something went wrong while loading it."}
            </p>
          <Button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Try loading this property again">
              <RefreshCw
                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
              />
              <span>Try again</span>
            </Button>
          </div>
          </section>
        )}

        {!isPending && !isError && properties.length === 0 && (
          <section className="min-h-[50vh] flex flex-col items-center justify-center gap-2.5">
            <AlertCircle className="size-10 text-muted-foreground" />
          <div className="flex flex-col items-center text-center gap-1">
            <h2>You haven't saved any properties yet</h2>
            <p role="alert"
                 aria-live="assertive"
              className="text-[14px] leading-[20px] text-muted-foreground">
              These wishlists may no longer be available.
            </p>
          </div>
          </section>
        )}

        {!isPending && !isError && properties.length > 0 && (
          <div className="mt-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3 lg:gap-4">
            {properties.map((property) => {
              const photos = property.photos?.slice().sort((a: { position: number },b: { position: number },) => a.position - b.position,);
               const coverImage = photos?.[0]?.url;
            return (
                <article key={property.id}
                         className="group w-full min-w-0">
                <AspectRatio
                    ratio={1}
                    className="w-full overflow-hidden rounded-xl">
                    {coverImage && (
                    <img
                      src={coverImage}
                      alt={property.title}
                      loading="lazy"
                       decoding="async"
                      className="w-full h-full object-cover"
                    />
                  )}
                  </AspectRatio>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}