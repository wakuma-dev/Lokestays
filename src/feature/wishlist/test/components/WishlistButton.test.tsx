import { describe, vi, it, beforeEach, afterEach, expect } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { WishlistButton, 
        useWishlistQuery, 
         useAddWishlistMutation, 
         useRemoveWishlistMutation} from "@/feature/wishlist";
import { useNavigate } from "@tanstack/react-router";
import { useToast } from "@/components/ui/toast";
import { useAuthStore } from "@/feature/auth";
import { useWishlistQuery as useDirectWishlistQuery } from "@/feature/wishlist/queries/wishlistQueries";
import {
    useAddWishlistMutation as useDirectAddWishlistMutation,
    useRemoveWishlistMutation as useDirectRemoveWishlistMutation
} from "@/feature/wishlist/mutations/wishlistMutations";


const mockNavigate = vi.fn();
const mockAddToast = vi.fn();
const mockAddMutateAsync = vi.fn();
const mockRemoveMutateAsync = vi.fn();


vi.mock("@tanstack/react-router", () => ({
    useNavigate: vi.fn(() => mockNavigate)
}));

vi.mock("@/components/ui/toast", () => ({
    useToast: vi.fn(() => ({add: mockAddToast}))
}));

vi.mock("@/feature/auth", () => ({
     useAuthStore: vi.fn()
}));

vi.mock("@/feature/wishlist", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/feature/wishlist")>();
    return {
        ...actual,
        useWishlistQuery: vi.fn(),
        useAddWishlistMutation: vi.fn(),
        useRemoveWishlistMutation: vi.fn()
    };
});

vi.mock("@/feature/wishlist/queries/wishlistQueries", () => ({
    useWishlistQuery: vi.fn()
}));

vi.mock("@/feature/wishlist/mutations/wishlistMutations", () => ({
    useAddWishlistMutation: vi.fn(),
    useRemoveWishlistMutation: vi.fn()
}));

type AuthUser = { uid: string } | null;

function configureMocks(options: {
    user: AuthUser,
    wishlistedIds?: string[];
    addPending?: boolean;
    removePending?: boolean;
}){
    const {
        user,
        wishlistedIds = [],
        addPending = false,
        removePending = false
    } = options;

    const authState = {
        user: user as import("firebase/auth").User | null,
        loading: false,
        isSubmitting: false,
        error: null,
        setUser: vi.fn(),
        setLoading: vi.fn(),
        signup: vi.fn(),
        login: vi.fn(),
        logout: vi.fn()
    };

    vi.mocked(useAuthStore).mockImplementation(
        (selector) => selector(authState)
    );
    vi.mocked(useNavigate).mockReturnValue(mockNavigate);
    vi.mocked(useToast).mockReturnValue({
        add: mockAddToast,
        toasts: [],
        close: vi.fn(),
        update: vi.fn(),
        promise: vi.fn()
    } as unknown as ReturnType<typeof useToast>);
    vi.mocked(useWishlistQuery).mockReturnValue({
    data: wishlistedIds.map((propertyId) => ({ propertyId })),
  } as ReturnType<typeof useWishlistQuery>);
    vi.mocked(useDirectWishlistQuery).mockReturnValue({
    data: wishlistedIds.map((propertyId) => ({ propertyId })),
  } as ReturnType<typeof useDirectWishlistQuery>);
    vi.mocked(useAddWishlistMutation).mockReturnValue({
        mutateAsync: mockAddMutateAsync,
        isPending: addPending
    } as unknown as ReturnType<typeof useAddWishlistMutation>);
    vi.mocked(useDirectAddWishlistMutation).mockReturnValue({
        mutateAsync: mockAddMutateAsync,
        isPending: addPending
    } as unknown as ReturnType<typeof useDirectAddWishlistMutation>);
    vi.mocked(useRemoveWishlistMutation).mockReturnValue({
        mutateAsync: mockRemoveMutateAsync,
        isPending: removePending
    } as unknown as ReturnType<typeof useRemoveWishlistMutation>);
    vi.mocked(useDirectRemoveWishlistMutation).mockReturnValue({
        mutateAsync: mockRemoveMutateAsync,
        isPending: removePending
    } as unknown as ReturnType<typeof useDirectRemoveWishlistMutation>);

}

describe("WishlistButton", () => {
    let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
    vi.clearAllMocks();
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockAddMutateAsync.mockResolvedValue(undefined);
    mockRemoveMutateAsync.mockResolvedValue(undefined);
    });

    afterEach(() => {
     consoleErrorSpy.mockRestore();
    });

    it("should redirect to unauthenticated user to /login on click", async () => {
        configureMocks({ user: null });

        render(<WishlistButton propertyId="property-123" />);
        const button = screen.getByRole("button", { name: "Add to wishlist"});
        expect(button).toHaveAttribute("aria-pressed", "false");
        fireEvent.click(button);

        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledTimes(1);
            expect(mockNavigate).toHaveBeenCalledWith({ to: "/login" });
        });

        expect(mockAddMutateAsync).not.toHaveBeenCalled();
        expect(mockRemoveMutateAsync).not.toHaveBeenCalled();
        expect(mockAddToast).not.toHaveBeenCalled();
       });

       it("adds property to wishlist and shows add toast", async () => {
          configureMocks({user: {uid: "user-123"}, wishlistedIds: []});

          render(<WishlistButton propertyId="prop-123" />);
          const button = screen.getByRole("button", {
            name: "Add to wishlist"
          });
          fireEvent.click(button);

          await waitFor(() => {
            expect(mockAddMutateAsync).toHaveBeenCalledTimes(1);
            expect(mockAddMutateAsync).toHaveBeenCalledWith({ propertyId: "prop-123"});
            expect(mockAddToast).toHaveBeenCalledWith({
                type: "add",
                title: "Added",
                description: "Saved to wishlist"
            });
          });
           expect(mockRemoveMutateAsync).not.toHaveBeenCalled();
       });

       it("removes property from wishlist when already wishlisted", async () => {
        configureMocks({
            user: { uid: "user-123"},
            wishlistedIds: ["prop-101"]
        });
        render(<WishlistButton propertyId="prop-101" />);
        const button = screen.getByRole("button", { name: "Remove from wishlist"});
        expect(button).toHaveAttribute("aria-pressed", "true");
        fireEvent.click(button);

        await waitFor(() => {
        expect(mockRemoveMutateAsync).toHaveBeenCalledTimes(1);
        expect(mockRemoveMutateAsync).toHaveBeenCalledWith({ propertyId: "prop-101" });
        expect(mockAddToast).toHaveBeenCalledWith({
        type: "remove",
        title: "Removed",
        description: "Removed from wishlist",
      });
       expect(mockAddMutateAsync).not.toHaveBeenCalled();
        });
       });

    it("logs error and shows error toast when mutation rejects", async () => {
    configureMocks({ user: { uid: "user-123" }, wishlistedIds: [] });
    mockAddMutateAsync.mockRejectedValueOnce(new Error("Network write failed"));

    render(<WishlistButton propertyId="prop-101" />);
    fireEvent.click(screen.getByRole("button", { name: "Add to wishlist" }));

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Wishlist operation failed:",
        expect.any(Error),
      );
      expect(mockAddToast).toHaveBeenCalledWith({
        type: "error",
        title: "Error",
        description: "Wishlist operation failed",
      });
    });
  });

  it("disables button when add or remove mutation is pending", () => {
    configureMocks({
      user: { uid: "user-123" },
      addPending: true,
      removePending: false,
    });

    render(<WishlistButton propertyId="prop-101" />);
    const button = screen.getByRole("button", { name: "Add to wishlist" });

    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(mockAddMutateAsync).not.toHaveBeenCalled();
  });
})