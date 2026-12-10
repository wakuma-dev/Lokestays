import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";
import { useAuth, useAuthStore } from "./feature/auth";

interface AuthUser {
  uid: string;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
}

interface RouterContext {
  authLoading: boolean;
  authUser: AuthUser | null;
}

const mocks = vi.hoisted(() => ({
  authState: {
    user: null as AuthUser | null,
    loading: true,
  },
}));

vi.mock("@tanstack/react-router", () => ({
  RouterProvider: ({ context }: { context: RouterContext }) => (
    <div
      data-testid="router-provider"
      data-loading={String(context.authLoading)}
      data-user={context.authUser?.uid ?? "null"}
    >
      Router rendered
    </div>
  ),
}));

vi.mock("./app/router/router", () => ({
  router: {},
}));

vi.mock("./feature/auth", () => ({
  useAuth: vi.fn(),

  useAuthStore: vi.fn(
    (selector: (state: AuthState) => unknown) =>
      selector(mocks.authState),
  ),
}));

describe("App", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authState = {
      user: null,
      loading: true,
    };
  });

  test("should render RouterProvider", () => {
    render(<App />);
    expect(screen.getByTestId("router-provider")).toBeInTheDocument();
  });

  test("should initialize authentication", () => {
    render(<App />);
    expect(useAuth).toHaveBeenCalledTimes(1);
  });

  test("should read authentication state from Zustand", () => {
    render(<App />);
    expect(useAuthStore).toHaveBeenCalledTimes(2);
  });

  test("should pass loading state to RouterProvider", () => {
    render(<App />);
    expect(screen.getByTestId("router-provider"))
      .toHaveAttribute("data-loading", "true");
  });

  test("should pass authenticated user to RouterProvider", () => {
    mocks.authState = {
      user: { uid: "user-123" },
      loading: false,
    };

    render(<App />);

    const routerProvider = screen.getByTestId("router-provider");
     expect(routerProvider).toHaveAttribute("data-user", "user-123");
    expect(routerProvider).toHaveAttribute("data-loading", "false");
  });
});