import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FacebookLoginButton } from "../../components/FacebookLoginButton";
import { useFacebookLogin } from "../../hooks/useFacebookLogin";

const mockNavigate = vi.fn().mockResolvedValue(undefined);
const mockMutate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}));
vi.mock("../../hooks/useFacebookLogin", () => ({
  useFacebookLogin: vi.fn(),
}));

const setHookState = (
  overrides: Partial<{
    mutate: typeof mockMutate;
    isPending: boolean;
    error: Error | null;
  }> = {},
): void => {
  vi.mocked(useFacebookLogin).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useFacebookLogin>);
};

describe("Facebook login button", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockResolvedValue(undefined);
    setHookState();
  });
  afterEach(() => {
    vi.resetAllMocks();
  });
  it("triggers mutate with undefined and onSuccess callback", async () => {
    const user = userEvent.setup();
    render(<FacebookLoginButton redirect="/dashboard" />);
    await user.click(screen.getByRole("button"));
    expect(mockMutate).toHaveBeenCalledWith(
      undefined,
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });
  it("navigates to a safe relative redirect", async () => {
    const user = userEvent.setup();
    mockMutate.mockImplementation(
      (_variables: undefined, options?: { onSuccess?: () => Promise<void> }) => {
        void options?.onSuccess?.();
      },
    );
    render(<FacebookLoginButton redirect="/trips/saved" />);
    await user.click(screen.getByRole("button"));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({
        to: "/trips/saved",
        replace: true,
      });
    });
  });
  it("falls back to root for protocol-relative redirects", async () => {
    const user = userEvent.setup();
    mockMutate.mockImplementation(
      (_variables: undefined, options?: { onSuccess?: () => Promise<void> }) => {
        void options?.onSuccess?.();
      },
    );
    render(<FacebookLoginButton redirect="//evil.example.com" />);
    await user.click(screen.getByRole("button"));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({
        to: "/",
        replace: true,
      });
    });
  });
  it("falls back to root when redirect is omitted", async () => {
    const user = userEvent.setup();
    mockMutate.mockImplementation(
      (_variables: undefined, options?: { onSuccess?: () => Promise<void> }) => {
        void options?.onSuccess?.();
      },
    );
    render(<FacebookLoginButton />);
    await user.click(screen.getByRole("button"));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({
        to: "/",
        replace: true,
      });
    });
  });
  it("disables the button when pending", () => {
    setHookState({ isPending: true });
    render(<FacebookLoginButton />);
    expect(screen.getByRole("button")).toBeDisabled();
  });
  it("renders mutation errors", () => {
    setHookState({ error: new Error("Popup blocked by browser") });
    render(<FacebookLoginButton />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Popup blocked by browser",
    );
  });
});

