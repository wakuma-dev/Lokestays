import { useQuery } from "@tanstack/react-query";
import { getWishlistProperties, getWishlists} from "@/feature/wishlist"
export const WISHLIST_QUERY_KEY = ["wishlists"] as const;

export function getWishlistQueryKey(userId: string){
    return [...WISHLIST_QUERY_KEY, userId] as const;
}

export function useWishlistQuery(userId: string){
    return useQuery({
        queryKey: getWishlistQueryKey(userId),
        queryFn: getWishlists,
        enabled: Boolean(userId),
        retry: 2,
        refetchOnWindowFocus: false,
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 10,
    });
}

export const WISHLIST_PROPERTIES_QUERY_KEY = ["wishlist-properties"] as const;
export function getWishlistPropertiesQueryKey(propertyIds: string[]) {
  return [
    ...WISHLIST_PROPERTIES_QUERY_KEY,
    ...[...new Set(propertyIds)].sort(),
  ] as const;
}

export function useWishlistPropertiesQuery(propertyIds: string[]) {
  const uniquePropertyIds = [...new Set(propertyIds)].sort();
  return useQuery({
    queryKey: getWishlistPropertiesQueryKey(uniquePropertyIds),
    queryFn: () => getWishlistProperties(uniquePropertyIds),
    enabled: uniquePropertyIds.length > 0,
    retry: 2,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
}