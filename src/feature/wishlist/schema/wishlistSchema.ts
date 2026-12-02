import { z } from "zod";
import { Timestamp } from "firebase/firestore"
export const wishlistSchema = z.object({
  id: z.string().min(1, { message: "Wishlist Id is required"}),
  userId: z.string().min(1, { message: "User Id is required"}),
  propertyId: z.string().min(1, { message: "Property id is required"}),
  createdAt: z.instanceof(Timestamp, { message: "Created At is required"}),
 });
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