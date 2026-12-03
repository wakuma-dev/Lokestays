import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
    addWishlist,
    removeWishlist,
} from "../api/wishlist.api";
import type {
    CreateWishlistInput,
    OptimisticWishlist,
    Wishlist,
    WishlistPropertyIdParams,
} from "../types/wishlist.types";
import {
    getWishlistQueryKey,
    WISHLIST_QUERY_KEY,
} from "../queries/wishlistQueries";

type WishlistCache = Array<Wishlist | OptimisticWishlist>;
type WishlistContext = {
    previousWishlist: WishlistCache | undefined;
};

export function useAddWishlistMutation(userId: string){
    const queryClient = useQueryClient();
    const normalizedUserId = userId.trim();
    const wishlistQueryKey = getWishlistQueryKey(normalizedUserId);

    return useMutation<Wishlist, Error, CreateWishlistInput, WishlistContext>({
        mutationKey: [...WISHLIST_QUERY_KEY, "add"],
        mutationFn: async (input) => {
            if (!normalizedUserId) {
                throw new Error("User Id is required to add a wishlist");
            }
            return addWishlist(input);
        },
        onMutate: async (input) => {
            await queryClient.cancelQueries({
                queryKey: wishlistQueryKey,
            });

            const previousWishlist =
                queryClient.getQueryData<WishlistCache>(
                    wishlistQueryKey,
                );

            queryClient.setQueryData<WishlistCache>(
                wishlistQueryKey,
                (old) => [
                    ...(old ?? []).filter(
                        (wishlist) => wishlist.propertyId !== input.propertyId,
                    ),
                    {
                        id: `${normalizedUserId}_${input.propertyId}`,
                        userId: normalizedUserId,
                        propertyId: input.propertyId,
                        createdAt: null,
                    },
                ],
            );

            return { previousWishlist };
        },
        onError: (_error, _input, context) => {
            if (context?.previousWishlist !== undefined) {
                queryClient.setQueryData(
                    wishlistQueryKey,
                    context.previousWishlist,
                );
            } else {
                queryClient.removeQueries({
                    queryKey: wishlistQueryKey,
                    exact: true,
                });
            }
        },
        onSettled: () => {
            void queryClient.invalidateQueries({
                queryKey: wishlistQueryKey,
                exact: true,
            }).catch((error: unknown) => {
                console.error("Failed to refresh wishlist:", error);
            });
        },
    });
}

export function useRemoveWishlistMutation(userId: string){
    const queryClient = useQueryClient();
    const normalizedUserId = userId.trim();
    const wishlistQueryKey = getWishlistQueryKey(normalizedUserId);

    return useMutation<void, Error, WishlistPropertyIdParams, WishlistContext>({
        mutationKey: [...WISHLIST_QUERY_KEY, "remove"],
        mutationFn: async (input) => {
            if (!normalizedUserId) {
                throw new Error("User Id is required to remove a wishlist");
            }
            await removeWishlist(input);
        },
        onMutate: async (input) => {
            await queryClient.cancelQueries({
                queryKey: wishlistQueryKey,
            });

            const previousWishlist =
                queryClient.getQueryData<WishlistCache>(
                    wishlistQueryKey,
                );

            queryClient.setQueryData<WishlistCache>(
                wishlistQueryKey,
                (old) =>
                    (old ?? []).filter(
                        (wishlist) => wishlist.propertyId !== input.propertyId,
                    ),
            );

            return { previousWishlist };
        },
        onError: (_error, _input, context) => {
            if (context?.previousWishlist !== undefined) {
                queryClient.setQueryData(
                    wishlistQueryKey,
                    context.previousWishlist,
                );
            } else {
                queryClient.removeQueries({
                    queryKey: wishlistQueryKey,
                    exact: true,
                });
            }
        },
        onSettled: () => {
            void queryClient.invalidateQueries({
                queryKey: wishlistQueryKey,
                exact: true,
            }).catch((error: unknown) => {
                console.error("Failed to refresh wishlist:", error);
            });
        },
    });
}
