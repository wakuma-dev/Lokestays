import { Helmet } from "react-helmet-async";
import { useAuthStore } from "@/feature/auth"
import {
  useWishlistQuery,
  useWishlistPropertiesQuery,
} from "@/feature/wishlist";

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
  const propertyIds = wishlists.map(
    (wishlist) => wishlist.propertyId,
  );

  // 3. Retrieve the actual property documents.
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

  return (
    <main className="min-h-screen w-full bg-white p-4 sm:px-6 md:px-8 lg:px-12">
      <Helmet>
        <title>Your Wishlist | Lokestays</title>
        <meta
          name="description"
          content="Explore your favorite properties on Lokestays."
        />
      </Helmet>

      <section className="mx-auto max-w-7xl">
        <h1 className="text-2xl font-semibold">
          Your wishlist
        </h1>

        {isPending && <p>Loading your favorite properties...</p>}

        {isError && (
          <div>
            <p>Something went wrong: {error?.message}</p>

            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              Try again
            </button>
          </div>
        )}

        {!isPending && !isError && properties.length === 0 && (
          <p>You haven't saved any properties yet.</p>
        )}

        {!isPending && !isError && properties.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {properties.map((property) => {
              const photos = property.photos
  ?.slice()
  .sort(
    (
      a: { position: number },
      b: { position: number },
    ) => a.position - b.position,
  );

              const coverImage = photos?.[0]?.url;

              return (
                <article key={property.id}>
                  {coverImage && (
                    <img
                      src={coverImage}
                      alt={property.title}
                      className="h-64 w-full rounded-xl object-cover"
                    />
                  )}

                  <h2 className="mt-3 font-semibold">
                    {property.title}
                  </h2>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}