import type { z } from "zod";
import {
  wishlistSchema,
  wishlistCollectionSchema,
  createWishlistSchema,
  wishlistIdSchema,
  wishlistPropertyIdSchema,
} from "../schema/wishlistSchema";
export interface OptimisticWishlist {
    id: string;
    userId: string;
    propertyId: string;
    createdAt: null;
}
export type Wishlist = z.infer<typeof wishlistSchema>;
export type WishlistCollection = z.infer<typeof wishlistCollectionSchema>;
export type CreateWishlistInput = z.infer<typeof createWishlistSchema>;
export type WishlistIdParams = z.infer<typeof wishlistIdSchema>;
export type WishlistPropertyIdParams = z.infer<typeof wishlistPropertyIdSchema>;