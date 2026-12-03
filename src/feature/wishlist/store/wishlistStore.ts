import { create } from "zustand";
import { persist, createJSONStorage, devtools } from "zustand/middleware";
import { getWishlists, addWishlist, removeWishlist, type Wishlist} from "@/feature/wishlist";

interface WishlistState {
    wishlists: Wishlist[];
    setWishlists: (wishlists: Wishlist[]) => void;
    fetchWishlists: () => Promise<void>;
    addWishlist: (wishlist: Wishlist) => Promise<void>;
    removeWishlist: (wishlistId: string) => Promise<void>;
}
export const useWishlistStore = create<WishlistState>()(
    devtools(
        persist(
            (set, get) => ({
                wishlists: [],
                setWishlists: (wishlists) => set({wishlists}),
                fetchWishlists: async () => {
                    const wishlists = await getWishlists();
                    set({ wishlists},
                        false,
                        "fetchWishlists"
                    )
                },
                addWishlist: async (wishlist) => {
                    const existingWishlist = get().wishlists.some((w) => w.propertyId === wishlist.propertyId)
                    if(existingWishlist) return;
                    await addWishlist({
                        propertyId: wishlist.propertyId
                    });
                    set((state) => ({
                        wishlists: [...state.wishlists, wishlist]
                    }), false, "addWishlist");
                },
                 removeWishlist: async (wishlistId) => {
                    await removeWishlist({
                        propertyId: wishlistId.split("_")[1]
                    });
                    set((state) => ({
                        wishlists: state.wishlists.filter((w) => w.propertyId !== wishlistId.split("_")[1])
                    }), false, "removeWishlist");
                }
            }),
            {
                name: "lokestays-wishlist-storage",
                partialize: (state) => ({
                    wishlists: state.wishlists
                }),
                storage: createJSONStorage(() => localStorage)
            }
        )
    )
)