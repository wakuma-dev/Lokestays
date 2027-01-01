import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen, waitFor } from "@/test/utils/render";
import userEvent from "@testing-library/user-event";
import { useNavigate } from "@tanstack/react-router";
import UserMenu from "./UserMenu";
import { useAuthStore, logout } from "@/feature/auth";
vi.mock("@tanstack/react-router", () => ({
  useNavigate: vi.fn(),
  Link: ({
    to,
    children,
    ...props
  }: {
    to: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/feature/auth", () => ({
  useAuthStore: vi.fn(),
  logout: vi.fn(),
}));
interface MockAuthState {
  user: { id: string; email: string } | null;
}
describe("UserMenu", () => {
  const mockNavigate = vi.fn<() => Promise<void>>();
  const mockLogout = logout as Mock<() => Promise<void>>;
  const mockUseAuthStore = useAuthStore as unknown as Mock<
    (selector: (state: MockAuthState) => MockAuthState["user"]) => MockAuthState["user"]>;
  beforeEach(() => {
    vi.clearAllMocks();
    (useNavigate as Mock).mockReturnValue(mockNavigate);
    mockNavigate.mockResolvedValue(undefined);
    mockLogout.mockResolvedValue(undefined);
    mockUseAuthStore.mockImplementation((selector) => selector({ user: null }));
  });
  const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
    const triggerButton = screen.getByRole("button", { name: /open user menu/i });
    await user.click(triggerButton);
  };
  it("renders the menu trigger button with accessible attributes", () => {
    render(<UserMenu />);
    const triggerButton = screen.getByRole("button", { name: /open user menu/i });
    expect(triggerButton).toBeInTheDocument();
    expect(triggerButton).toHaveAttribute("type", "button");
  });
  it("opens the popover and displays navigation links when unauthenticated", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);
    await openMenu(user);
    const wishlistLink = screen.getByRole("link", { name: /wishlist/i });
    expect(wishlistLink).toHaveAttribute("href", "/wishlist");
    const becomeHostLink = screen.getByRole("link", {
      name: /become a host on lokestays/i,
    });
    expect(becomeHostLink).toHaveAttribute(
      "href",
      "https://wakuma-dev.github.io/Lokestays-host-dashboard"
    );
    expect(becomeHostLink).toHaveAttribute("target", "_blank");
    expect(becomeHostLink).toHaveAttribute("rel", "noopener noreferrer");
    const loginLink = screen.getByRole("link", { name: /log in or sign up/i });
    expect(loginLink).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("button", { name: /log out/i })).not.toBeInTheDocument();
  });
  it("displays the logout button and hides the login link when authenticated", async () => {
    mockUseAuthStore.mockImplementation((selector) =>
      selector({ user: { id: "usr_123", email: "engineer@lokestays.com" } }));
    const user = userEvent.setup();
    render(<UserMenu />);
    await openMenu(user);
    expect(screen.getByRole("button", { name: /log out/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /log in or sign up/i })
    ).not.toBeInTheDocument();
  });
  it("executes logout and navigates to root on successful sign-out", async () => {
    mockUseAuthStore.mockImplementation((selector) =>
      selector({ user: { id: "usr_123", email: "engineer@lokestays.com" } })
    );
    const user = userEvent.setup();
    render(<UserMenu />);
    await openMenu(user);
    await user.click(screen.getByRole("button", { name: /log out/i }));
    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/" });
    });
     expect(mockLogout.mock.invocationCallOrder[0]).toBeLessThan(
      mockNavigate.mock.invocationCallOrder[0]
    );
  });
  it("catches logout failures, logs the error, and prevents navigation", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const networkError = new Error("503 Service Unavailable");
    mockLogout.mockRejectedValueOnce(networkError);
    mockUseAuthStore.mockImplementation((selector) =>
      selector({ user: { id: "usr_123", email: "engineer@lokestays.com" } })
    );
    const user = userEvent.setup();
    render(<UserMenu />);
    await openMenu(user);
    await user.click(screen.getByRole("button", { name: /log out/i }));
    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to log out:", networkError);
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});