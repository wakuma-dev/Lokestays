import { beforeEach, vi, it, describe, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NavActions from "./NavActions";
type MockAuthUser = {
    uid?: string;
    displayName?: string | null;
} | null;

interface MockAuthState {
    user: MockAuthUser;
}

type MockProfileData = {
  fullName?: string | null;
} | undefined;

let mockAuthState: MockAuthState = {
  user: null,
};

let mockProfileQueryResult: { data: MockProfileData } = {
  data: undefined,
};

const mockUseProfileQuery = vi.fn((_userId: string) => mockProfileQueryResult);
  vi.mock("@/feature/auth", () => ({
  useAuthStore: (selector: (state: MockAuthState) => unknown) =>
    selector(mockAuthState),
}));
  vi.mock("@/feature/profile", () => ({
  useProfileQuery: (userId: string) => mockUseProfileQuery(userId),
  ProfileAvatar: ({
    fullName,
    userId,
  }: {
    fullName: string;
    userId?: string;
  }) => (
    <div
      data-testid="mock-profile-avatar"
      data-fullname={fullName}
      data-userid={userId ?? ""}
    />
  ),
}));
 vi.mock("./BecomeHostButton", () => ({
  default: () => <div data-testid="mock-become-host-button" />,
}));

vi.mock("./UserMenu", () => ({
  default: () => <div data-testid="mock-user-menu" />,
}));

describe("NavActions", () => {
  beforeEach(() => {
    // Reset shared mock state and call history before each test case.
    mockAuthState = { user: null };
    mockProfileQueryResult = { data: undefined };
    mockUseProfileQuery.mockClear();
  });

  // O(1) render, hook argument verification, and prop assertions per branch.
  it("renders all action slots with empty fallbacks when logged out", () => {
    render(<NavActions />);

    expect(mockUseProfileQuery).toHaveBeenCalledTimes(1);
    expect(mockUseProfileQuery).toHaveBeenCalledWith("");

    expect(screen.getByTestId("mock-become-host-button")).toBeInTheDocument();
    expect(screen.getByTestId("mock-user-menu")).toBeInTheDocument();

    const avatar = screen.getByTestId("mock-profile-avatar");
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveAttribute("data-fullname", "");
    expect(avatar).toHaveAttribute("data-userid", "");
  });

  it("prioritizes profile.fullName over user.displayName when profile data exists", () => {
    mockAuthState = {
      user: { uid: "user_123", displayName: "Auth Display Name" },
    };
    mockProfileQueryResult = {
      data: { fullName: "Wakuma Hailu" },
    };

    render(<NavActions />);

    expect(mockUseProfileQuery).toHaveBeenCalledWith("user_123");

    const avatar = screen.getByTestId("mock-profile-avatar");
    expect(avatar).toHaveAttribute("data-fullname", "Wakuma Hailu");
    expect(avatar).toHaveAttribute("data-userid", "user_123");
  });

  it("falls back to user.displayName when profile.fullName is null or undefined", () => {
    mockAuthState = {
      user: { uid: "user_456", displayName: "Fallback Display Name" },
    };
    mockProfileQueryResult = {
      data: { fullName: null },
    };

    render(<NavActions />);

    expect(mockUseProfileQuery).toHaveBeenCalledWith("user_456");

    const avatar = screen.getByTestId("mock-profile-avatar");
    expect(avatar).toHaveAttribute("data-fullname", "Fallback Display Name");
    expect(avatar).toHaveAttribute("data-userid", "user_456");
  });

  it("falls back to empty string when both profile.fullName and user.displayName are missing", () => {
    mockAuthState = {
      user: { uid: "user_789", displayName: null },
    };
    mockProfileQueryResult = {
      data: undefined,
    };

    render(<NavActions />);

    const avatar = screen.getByTestId("mock-profile-avatar");
    expect(avatar).toHaveAttribute("data-fullname", "");
    expect(avatar).toHaveAttribute("data-userid", "user_789");
  });
});