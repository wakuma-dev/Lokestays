import { Timestamp } from "firebase/firestore";
import { z } from "zod";
export const wishlistSchema = z.object({
  id: z.string().min(1, { message: "Wishlist Id is required" }),
  userId: z.string().min(1, { message: "User Id is required" }),
  propertyId: z.string().min(1, { message: "Property Id is required" }),
  createdAt: z.instanceof(Timestamp, {
    message: "Created At must be a Firestore Timestamp",
  }),
});
export const wishlistPropertyIdsSchema = z
  .array(z.string().trim().min(1).max(150))
  .max(100);

export const wishlistCollectionSchema = z.array(wishlistSchema);
export const createWishlistSchema = z.object({
  propertyId: z.string().trim().min(1).max(150),
});
export const wishlistIdSchema = z.object({
  wishlistId: z.string().trim().min(1).max(150),
});
export const wishlistPropertyIdSchema = z.object({
  propertyId: z.string().trim().min(1).max(150),
});