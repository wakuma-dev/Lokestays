import { describe, expect, it, vi, beforeEach, afterEach} from "vitest";
import { auth } from "@/lib/firebase/auth";
import { getDocs } from "firebase/firestore";
import { getWishlists, addWishlist, removeWishlist } from "@/feature/wishlist";
import { runTransaction, type Transaction } from "firebase/firestore";
vi.mock("firebase/firestore", async (importOriginal) => {
    const actual = await importOriginal<typeof import("firebase/firestore")>();
    return {
        ...actual,
        getDocs: vi.fn(),
        runTransaction: vi.fn()
    }
});
describe("removeWishlist", () => {
    const mockTransaction = {
        get: vi.fn(),
        delete: vi.fn(),
    }
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(auth, "currentUser", "get").mockReturnValue({
            uid: "user-123"
        } as import("firebase/auth").User);
      });
    afterEach(() => {
        vi.restoreAllMocks()
    });
    const executeTransaction = () => {
        vi.mocked(runTransaction).mockImplementation(
            async (_firestore, updateFunction) => 
                updateFunction(mockTransaction as unknown as Transaction)
        )
    };

    it("should throw an error when the user is not authenticated", async () => {
        vi.spyOn(auth, "currentUser", "get").mockReturnValue(null);
        await expect(
            removeWishlist({propertyId: "property-123"})
        ).rejects.toThrow("User is not authenticated");
        expect(runTransaction).not.toHaveBeenCalled();
    });
    it("shouldn't delete when the wishlist does not exists", async () => {
        mockTransaction.get.mockResolvedValue({
            exists: () => false
        });
        executeTransaction();
        await removeWishlist({
            propertyId: "property-123"
        });
        expect(runTransaction).toHaveBeenCalledTimes(1);
        expect(mockTransaction.get).toHaveBeenCalledTimes(1);
        expect(mockTransaction.delete).not.toHaveBeenCalled();  
    });
    it("should throw an error when the wishlist belongs to another user", async () => {
       mockTransaction.get.mockResolvedValue({
        exists: () => true,
        data: () => ({
            userId: "user-456",
            propertyId: "property-123"
        })
       });
       executeTransaction();
       await expect(removeWishlist({
        propertyId: "property-123"
       })).rejects.toThrow("You cannot remove another user's wishlist.")
    });
    it("should delete the wishlist when it belongs to the authenticated user", async () => {
    mockTransaction.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: "user-123",
        propertyId: "property-123",
      }),
    });

    executeTransaction();
    await removeWishlist({
      propertyId: "property-123",
    });

    expect(mockTransaction.delete).toHaveBeenCalledTimes(1);
  });
})
describe("addWishlist", () => {
   beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(auth, "currentUser", "get").mockReturnValue({
        uid: "user-123"
    } as import("firebase/auth").User);
   });
   afterEach(() => {
    vi.restoreAllMocks();
   })
   it("should throw an error when the user is not authenticated", async () => {
    vi.spyOn(auth, "currentUser", "get").mockReturnValue(null);
    const input = {
        propertyId: ""
    }
    await expect(addWishlist(input)).rejects.toThrow("User is not authenticated");
    expect(addWishlist);
    expect(runTransaction).not.toHaveBeenCalled(); 
   })
});
describe("getWishlist", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(auth, "currentUser", "get").mockReturnValue({
            uid: "user-123"
       } as import("firebase/auth").User)
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });
    it("should throw an error when user is not authenticated", async () => {
      vi.spyOn(auth, "currentUser", "get").mockReturnValue(null);
      await expect(getWishlists()).rejects.toThrow("User is not authenticated");

      expect(getDocs).not.toHaveBeenCalled();
    });
    it("should handle Firestore network failure", async () => {
        const networkError = new Error("Firestore network failure");
        vi.mocked(getDocs).mockRejectedValue(networkError);
        await expect(getWishlists()).rejects.toThrow("Firestore network failure");
        expect(getDocs).toHaveBeenCalledTimes(1);
    });
   });