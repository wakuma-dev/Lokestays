import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { HelmetProvider } from "react-helmet-async";
import { useAuthStore } from "@/feature/auth";
import { useWishlistPropertiesQuery, useWishlistQuery } from "@/feature/wishlist";
import  Wishlist from "./Wishlist";
vi.mock("react-helmet-async", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-helmet-async")>();
  return {
    ...actual,
    Helmet: ({ children }: { children?: ReactNode }) => <>{children}</>,
  };
});
vi.mock("@/feature/auth", () => ({
  useAuthStore: vi.fn(),
}));
vi.mock("@/feature/wishlist", () => ({
  useWishlistQuery: vi.fn(),
  useWishlistPropertiesQuery: vi.fn(),
  WishlistSkeleton: ({ count }: { count: number }) => (
    <div data-testid="wishlist-skeleton" data-count={count}>
      Loading {count} wishlists...
    </div>
  ),
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
}));
vi.mock("lucide-react", () => ({
  AlertCircle: () => <svg data-testid="alert-circle" />,
  RefreshCw: ({ className }: { className?: string }) => (
    <svg data-testid="refresh-cw" className={className} />
  ),
}));
vi.mock("@/components/ui/aspect-ratio", () => ({
  AspectRatio: ({ children }: { children: ReactNode }) => (
    <div data-testid="aspect-ratio">{children}</div>
  ),
}));
interface StubAuthUser {
  readonly uid: string;
  readonly displayName?: string | null;
  readonly email?: string | null;
}
interface WishlistEntry {
  readonly id: string;
  readonly propertyId: string;
}
interface PropertyPhoto {
  readonly url: string;
  readonly position: number;
}
interface WishlistProperty {
  readonly id: string;
  readonly title: string;
  readonly photos?: readonly PropertyPhoto[];
}
type AuthStoreState = Parameters<Parameters<typeof useAuthStore>[0]>[0];
const mockUseAuthStore = vi.mocked(useAuthStore);
const mockUseWishlistQuery = vi.mocked(useWishlistQuery);
const mockUseWishlistPropertiesQuery = vi.mocked(useWishlistPropertiesQuery);
const setAuthUser = (user: StubAuthUser | null): void => {
  mockUseAuthStore.mockImplementation((selector) =>
    selector({
      user: user as AuthStoreState["user"],
      loading: false,
      isSubmitting: false,
      error: null,
    } as AuthStoreState),
  );
};
const setWishlistQueryState = (
  overrides: {
    data?: readonly WishlistEntry[];
    isPending?: boolean;
    isError?: boolean;
    error?: unknown;
  } = {},
): void => {
  mockUseWishlistQuery.mockReturnValue({
    data: [],
    isPending: false,
    isError: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useWishlistQuery>);
};
const setPropertiesQueryState = (
  overrides: {
    data?: readonly WishlistProperty[];
    isPending?: boolean;
    isError?: boolean;
    error?: unknown;
    refetch?: ReturnType<typeof vi.fn>;
    isFetching?: boolean;
  } = {},
): ReturnType<typeof vi.fn> => {
  const refetch = overrides.refetch ?? vi.fn().mockResolvedValue(undefined);
  mockUseWishlistPropertiesQuery.mockReturnValue({
    data: [],
    isPending: false,
    isError: false,
    error: null,
    isFetching: false,
    ...overrides,
    refetch,
  } as unknown as ReturnType<typeof useWishlistPropertiesQuery>);
  return refetch;
};
const tree = () => (
  <HelmetProvider>
    <Wishlist />
  </HelmetProvider>
);
const renderWishlist = () => ({
  user: userEvent.setup(),
  ...render(tree()),
});
describe("Wishlist", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(cleanup);
  it("passes empty uid when signed out and shows skeleton while wishlist query is pending", () => {
    setAuthUser(null);
    setWishlistQueryState({ isPending: true });
    setPropertiesQueryState({ isPending: true });
    renderWishlist();
    expect(mockUseWishlistQuery).toHaveBeenCalledWith("");
    expect(mockUseWishlistPropertiesQuery).toHaveBeenCalledWith([]);
    expect(screen.getByTestId("wishlist-skeleton")).toHaveAttribute("data-count", "0");
    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });
  it("deduplicates propertyIds and stays pending while properties query loads", () => {
    setAuthUser({ uid: "user-1" });
    setWishlistQueryState({
      data: [
        { id: "w1", propertyId: "prop-a" },
        { id: "w2", propertyId: "prop-b" },
        { id: "w3", propertyId: "prop-a" },
      ],
    });
    setPropertiesQueryState({ isPending: true });
    renderWishlist();
    expect(mockUseWishlistQuery).toHaveBeenCalledWith("user-1");
    expect(mockUseWishlistPropertiesQuery).toHaveBeenCalledWith(["prop-a", "prop-b"]);
    expect(screen.getByTestId("wishlist-skeleton")).toHaveAttribute("data-count", "2");
  });
it("renders error state, retries on click, and disables retry while fetching", async () => {
    setAuthUser({ uid: "user-1" });
    setWishlistQueryState({ data: [{ id: "w1", propertyId: "prop-a" }] });
    const refetch = setPropertiesQueryState({
      isError: true,
      error: new Error("Failed to load wishlists"),
    });
    const { user, rerender } = renderWishlist();
    expect(screen.getByRole("heading", { level: 1, name: /wishlists/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Unable to load property" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Failed to load wishlists");
    const retryName = "Try loading this property again";
    await user.click(screen.getByRole("button", { name: retryName }));
    expect(refetch).toHaveBeenCalledTimes(1);
    setWishlistQueryState({ isError: true, error: "network-timeout" });
    setPropertiesQueryState({
      isError: true,
      error: "network-timeout",
      isFetching: true,
      refetch,
    });
    rerender(tree());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This property doesn't exist or something went wrong while loading it.",
    );
    const retryButton = screen.getByRole("button", { name: retryName });
    expect(retryButton).toBeDisabled();
    await user.click(retryButton);
    expect(refetch).toHaveBeenCalledTimes(1);
  });
  it("renders empty state when queries succeed with zero properties", () => {
    setAuthUser({ uid: "user-1" });
    setWishlistQueryState();
    setPropertiesQueryState();
    renderWishlist();
    expect(
      screen.getByRole("heading", { level: 2, name: "You haven't saved any properties yet" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "These wishlists may no longer be available.",
    );
  });
  it("sorts photos by position, renders cover images, and commits Helmet metadata", async () => {
    setAuthUser({ uid: "user-1" });
    setWishlistQueryState({
      data: [
        { id: "w1", propertyId: "p1" },
        { id: "w2", propertyId: "p2" },
      ],
    });
    setPropertiesQueryState({
      data: [
        {
          id: "p1",
          title: "Bole Loft",
          photos: [
            { url: "https://cdn.example.com/p1-pos2.jpg", position: 2 },
            { url: "https://cdn.example.com/p1-pos0.jpg", position: 0 },
            { url: "https://cdn.example.com/p1-pos1.jpg", position: 1 },
          ],
        },
        { id: "p2", title: "Photo-less Villa", photos: [] },
      ],
    });
    renderWishlist();
    const [first, second, ...rest] = screen.getAllByRole("article");
    if (!first || !second) throw new Error("Expected two property articles");
    expect(rest).toHaveLength(0);
    expect(within(first).getByRole("img", { name: "Bole Loft" })).toHaveAttribute(
      "src",
      "https://cdn.example.com/p1-pos0.jpg",
    );
    expect(within(second).queryByRole("img")).not.toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe("Your Wishlist | Lokestays"));
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      "content",
      "Explore your favorite properties on Lokestays.",
    );
  });
});