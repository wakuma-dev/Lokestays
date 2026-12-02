import type { z } from "zod";
import { wishlistSchema, createWishlistSchema } from "../schema/wishlistSchema";
export type Wishlist = z.infer<typeof wishlistSchema>;
export type CreateWishlistInput = z.infer<typeof createWishlistSchema>;
