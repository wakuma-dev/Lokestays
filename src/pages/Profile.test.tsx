import { describe, vi, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { useAuthStore } from "@/feature/auth";
import type { AuthUser } from "@/feature/auth/types/auth.types";
import Profile from "./Profile";
import {
  useProfileQuery,
  PROFILE_INFORMATION_SECTION_ID,
} from "@/feature/profile";
vi.mock("@/feature/auth", () => ({
  useAuthStore: vi.fn(),
}));
vi.mock("@/feature/profile", () => ({
  PROFILE_INFORMATION_SECTION_ID: "profile-information",
  useProfileQuery: vi.fn(),
  ProfileSkeleton: () => <div data-testid="profile-skeleton">Loading profile...</div>,
  ProfileCard: ({ fullName, userId }: { fullName: string; userId: string }) => (
    <div data-testid="profile-card" data-uid={userId}>
      {fullName}
    </div>
  ),
  BecomeHost: () => <div data-testid="become-host">Become Host</div>,
  ProfileInformation: ({
    uid,
    fullName,
    email,
    phoneNumber,
  }: {
    uid: string;
    fullName: string;
    email: string;
    phoneNumber: string;
  }) => (
    <div
      data-testid="profile-information"
      data-uid={uid}
      data-email={email}
      data-phone={phoneNumber}>
      {fullName}
    </div>
  ),
}));
interface QueryResultOverrides {
  readonly data?: {
    readonly uid?: string;
    readonly fullName?: string;
    readonly email?: string;
  } | null;
  readonly isPending?: boolean;
  readonly isError?: boolean;
  readonly error?: unknown;
  readonly refetch?: ReturnType<typeof vi.fn>;
  readonly isFetching?: boolean;
}
type StubAuthUser = Readonly<
  Pick<AuthUser, "uid"> & {
    displayName?: string | null;
    email?: string | null;
  }>;
type AuthStoreState = Parameters<Parameters<typeof useAuthStore>[0]>[0];
const mockUseAuthStore = vi.mocked(useAuthStore);
const mockUseProfileQuery = vi.mocked(useProfileQuery);
const setAuthUser = (user: StubAuthUser | null): void => {
  mockUseAuthStore.mockImplementation((selector) =>
    selector({
      user: user as AuthStoreState["user"],
      loading: false,
      isSubmitting: false,
      error: null,
    } as AuthStoreState)
  );
};
const setProfileQuery = (overrides: QueryResultOverrides = {}): ReturnType<typeof vi.fn> => {
  const refetch = overrides.refetch ?? vi.fn().mockResolvedValue(undefined);
  mockUseProfileQuery.mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    error: null,
    refetch,
    isFetching: false,
    ...overrides,
  } as unknown as ReturnType<typeof useProfileQuery>);
  return refetch;
};
const renderProfile = () => {
  const user = userEvent.setup();
  return {
    user,
    ...render(
      <HelmetProvider>
        <Profile />
      </HelmetProvider>
    ),
  };
};
describe("Profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.head.innerHTML = "";
  });
  it("renders ProfileSkeleton while query is pending and passes empty uid when signed out", () => {
    setAuthUser(null);
    setProfileQuery({ isPending: true });
    renderProfile();
    expect(mockUseProfileQuery).toHaveBeenCalledWith("");
    expect(screen.getByTestId("profile-skeleton")).toBeInTheDocument();
    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });
  it("renders Error message, retries on click, and disables button while fetching", async () => {
    setAuthUser({ uid: "uid-1", email: "wakuma@example.com" });
    const refetch = setProfileQuery({
      isError: true,
      error: new Error("Firestore permission denied"),
      isFetching: false,
    });
    const { user } = renderProfile();
    expect(screen.getByRole("heading", { name: "Unable to load property" })).toBeInTheDocument();
    expect(screen.getByText("Firestore permission denied")).toBeInTheDocument();
    const retryButton = screen.getByRole("button", { name: /try again/i });
    expect(retryButton).toBeEnabled();
    await user.click(retryButton);
    expect(refetch).toHaveBeenCalledTimes(1);
    setProfileQuery({
      isError: true,
      error: "non-error-failure",
      isFetching: true,
    });
    renderProfile();
    expect(screen.getByText("Something went wrong while loading this property.")).toBeInTheDocument();
    const fetchingButtons = screen.getAllByRole("button", { name: /try again/i });
    expect(fetchingButtons[fetchingButtons.length - 1]).toBeDisabled();
  });
  it("renders profile sections, resolves fallback props, and sets Helmet metadata", async () => {
    setAuthUser({
      uid: "auth-uid-42",
      displayName: "Auth Display Name",
      email: "auth@example.com",
    });
    setProfileQuery({
      data: {
        uid: "profile-uid-99",
        fullName: "Wakuma Hailu",
        email: "profile@example.com",
      },
    });
    renderProfile();
    expect(mockUseProfileQuery).toHaveBeenCalledWith("auth-uid-42");
    expect(screen.getByTestId("become-host")).toBeInTheDocument();
    const card = screen.getByTestId("profile-card");
    expect(card).toHaveTextContent("Wakuma Hailu");
    expect(card).toHaveAttribute("data-uid", "auth-uid-42");
    const info = screen.getByTestId("profile-information");
    expect(info.closest("section")).toHaveAttribute("id", PROFILE_INFORMATION_SECTION_ID);
    expect(info).toHaveAttribute("data-uid", "auth-uid-42");
    expect(info).toHaveAttribute("data-email", "profile@example.com");
    expect(info).toHaveAttribute("data-phone", "");
    await waitFor(() => {
      expect(document.title).toBe("My Profile | Lokestays");
    });
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      "content",
      "Manage your Lokestays guest profile, update your personal information, and manage your account settings."
    );
  });
  it("falls back to auth displayName and User default when profile fields are absent", () => {
    setAuthUser({
      uid: "auth-only",
      displayName: "Fallback Name",
      email: "fallback@example.com",
    });
    setProfileQuery({ data: null });
    renderProfile();
    expect(screen.getByTestId("profile-card")).toHaveTextContent("Fallback Name");
    expect(screen.getByTestId("profile-information")).toHaveAttribute(
      "data-email",
      "fallback@example.com"
    );
    setAuthUser({ uid: "minimal-uid" });
    setProfileQuery({ data: undefined });
    renderProfile();
    const cards = screen.getAllByTestId("profile-card");
    expect(cards[cards.length - 1]).toHaveTextContent("User");
    const infos = screen.getAllByTestId("profile-information");
    expect(infos[infos.length - 1]).toHaveAttribute("data-email", "");
  });
});