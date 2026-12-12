import { beforeEach, vi, it, describe, expect  } from "vitest";
import { screen, render, fireEvent } from "@testing-library/react";
import ProfileMenu from "./ProfileMenu";

type MockAuthUser = {
    displayName?: string | null;
    email?: string | null;
} | null;

type MockAuthState = {
    user: MockAuthUser;
    loading: boolean;
}

let mockAuthState: MockAuthState = {
    user: null,
    loading: false
}

const mockNavigate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => mockNavigate 
}));
vi.mock("@/feature/auth", () => ({
    useAuthStore: (selector: (state: MockAuthState) => unknown) => selector(mockAuthState),
}));

vi.mock("react-avatar", () => ({
    default: ({
        name,
        size,
        round
    }: {
        name?: string;
        size?: string;
        round: boolean;
    }) => (
        <div 
          data-testid="mock-avatar"
          data-name={name ?? ""}
          data-size={size ?? ""}
          data-round={String(Boolean(round))}
          />
    )
}))

vi.mock("lucide-react", () => ({
  CircleUserRound: () => <svg data-testid="fallback-user-icon" />,
}));
describe("ProfileMenu", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockAuthState = {
      user: null,
      loading: false,
    };
  });

  it("disables the button and blocks navigation while auth is loading", () => {
    mockAuthState = { user: null, loading: true };
    render(<ProfileMenu />);

    const button = screen.getByRole("button", { name: "Personal information" });
    expect(button).toBeDisabled();
    expect(screen.queryByTestId("mock-avatar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("fallback-user-icon")).not.toBeInTheDocument();

    fireEvent.click(button);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("renders fallback icon and navigates to /login when logged out", () => {
    mockAuthState = { user: null, loading: false };
    render(<ProfileMenu />);

    const button = screen.getByRole("button", { name: "Personal information" });
    expect(button).toBeEnabled();
    expect(screen.getByTestId("fallback-user-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("mock-avatar")).not.toBeInTheDocument();

    fireEvent.click(button);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/login" });
  });

  it("renders Avatar with trimmed displayName and navigates to /profile when authenticated", () => {
    mockAuthState = {
      user: { displayName: "  Wakuma Hailu  ", email: "wakuma@example.com" },
      loading: false,
    };
    render(<ProfileMenu />);

    const avatar = screen.getByTestId("mock-avatar");
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveAttribute("data-name", "Wakuma Hailu");
    expect(avatar).toHaveAttribute("data-size", "36");
    expect(avatar).toHaveAttribute("data-round", "true");
    expect(screen.queryByTestId("fallback-user-icon")).not.toBeInTheDocument();

    const button = screen.getByRole("button", { name: "Personal information" });
    fireEvent.click(button);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/profile" });
  });

  it("falls back to trimmed email when displayName is missing or whitespace", () => {
    mockAuthState = {
      user: { displayName: "   ", email: "  host@lokestays.et  " },
      loading: false,
    };
    render(<ProfileMenu />);

    const avatar = screen.getByTestId("mock-avatar");
    expect(avatar).toHaveAttribute("data-name", "host@lokestays.et");
  });

  it("renders fallback icon when authenticated user has neither displayName nor email", () => {
    mockAuthState = {
      user: { displayName: null, email: "" },
      loading: false,
    };
    render(<ProfileMenu />);

    expect(screen.getByTestId("fallback-user-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("mock-avatar")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Personal information" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/profile" });
  });
});