import {
  collection,
  doc,
  getDocs,
  query,
  where,
  serverTimestamp,
  runTransaction,
  documentId,
  type DocumentData,
  type QueryDocumentSnapshot
} from "firebase/firestore";
import { db } from "@/lib/firebase/firestore";
import { auth } from "@/lib/firebase/auth";
import { wishlistPropertyIdSchema, 
         wishlistSchema, 
         createWishlistSchema,
         wishlistCollectionSchema,
         type Wishlist,
         type CreateWishlistInput} from "@/feature/wishlist";
import { wishlistPropertyIdsSchema } from "@/feature/wishlist"; 
const WISHLIST_COLLECTION = "wishlists";
const getAuthenticatedUserId = (): string  => {
  const user = auth.currentUser;
  if(!user){
    throw new Error("User is not authenticated");
  }
  return user.uid;
}

export const getWishlists = async (): Promise<Wishlist[]> => {
    const userId = getAuthenticatedUserId();
    const wishlistRef = collection(db, WISHLIST_COLLECTION);
    const wishlistQuery = query(
        wishlistRef,
        where("userId", "==", userId)
    );
    const snapshot = await getDocs(wishlistQuery);
  
    const wishlist = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
    }));
    return wishlistCollectionSchema.parse(wishlist)
}
export const addWishlist = async (input: CreateWishlistInput): Promise<Wishlist> => {
  const userId = getAuthenticatedUserId();
  const validatedInput = createWishlistSchema.parse(input);
  const wishlistId = `${userId}_${validatedInput.propertyId}`;
  const wishlistRef = doc(
    db,
    WISHLIST_COLLECTION,
    wishlistId,
  );

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(wishlistRef);

    if (snapshot.exists()) {
      return wishlistSchema.parse({
        id: snapshot.id,
        ...snapshot.data(),
      });
    }

    const wishlist: Wishlist = {
      id: wishlistId,
      userId,
      propertyId: validatedInput.propertyId,
      createdAt: undefined as never,
    };

    transaction.set(wishlistRef, {
      userId,
      propertyId: validatedInput.propertyId,
      createdAt: serverTimestamp(),
    });

    return wishlist;
  });
};

export const removeWishlist = async (
  input: { propertyId: string },
): Promise<void> => {
  const userId = getAuthenticatedUserId();
  const validatedInput = wishlistPropertyIdSchema.parse(input);
  const wishlistId = `${userId}_${validatedInput.propertyId}`;
  const wishlistRef = doc(
    db,
    WISHLIST_COLLECTION,
    wishlistId,
  );

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(wishlistRef);
    if (!snapshot.exists()) {
      return;
    }
    const data = snapshot.data();
    if (data.userId !== userId) {
      throw new Error("You cannot remove another user's wishlist.");
    }
    transaction.delete(wishlistRef);
  });
};
export const getWishlistProperties = async (
  propertyIds: string[],
): Promise<DocumentData[]> => {
  const validatedIds = wishlistPropertyIdsSchema.parse(propertyIds);

  if (validatedIds.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(validatedIds)];
  const properties: DocumentData[] = [];

  // Firestore supports up to 30 IDs per `in` query.
  for (let index = 0; index < uniqueIds.length; index += 30) {
    const batchIds = uniqueIds.slice(index, index + 30);

    const propertiesQuery = query(
      collection(db, "propertyDrafts"),
      where(documentId(), "in", batchIds),
      where("status", "==", "approved"),
    );

    const snapshot = await getDocs(propertiesQuery);

    snapshot.forEach((propertyDoc: QueryDocumentSnapshot) => {
      properties.push({
        id: propertyDoc.id,
        ...propertyDoc.data(),
      });
    });
  }

  return properties;
};