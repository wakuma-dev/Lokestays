import { afterEach, beforeEach, describe, vi, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { GoogleLoginButton } from "../../components/GoogleLoginButton";
import { useGoogleLogin } from "../../hooks/useGoogleLogin";

const mockNavigate = vi.fn().mockResolvedValue(undefined);
const mockMutate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
     useNavigate: () => mockNavigate
}));
vi.mock("../../hooks/useGoogleLogin", () => ({
    useGoogleLogin: vi.fn()
}));
const setHookState = (
    overrides: Partial<{
       mutate: typeof mockMutate;
       isPending: boolean; 
       error: Error | null
    }> = {}
): void => {
     vi.mocked(useGoogleLogin).mockReturnValue({
        mutate: mockMutate,
        isPending: false,
        error: null,
        ...overrides
     } as unknown as ReturnType<typeof useGoogleLogin>)
}

describe("Google login button", () => {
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
        render(<GoogleLoginButton redirect="/dashboard" />);
        await user.click(screen.getByRole("button"));
        expect(mockMutate).toHaveBeenCalledWith(
           undefined,
           expect.objectContaining({ onSuccess: expect.any(Function) }),
        )
    });
    it("navigates to a safe relative redirect", async () => {
       const user = userEvent.setup();
       mockMutate.mockImplementation(
        (_variables: undefined, options?: {onSuccess?: () => Promise<void>}) => {
           void options?.onSuccess?.()
        }
       );
       render(<GoogleLoginButton redirect="/trips/saved/" />);
       await user.click(screen.getByRole("button"));
       await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith({
            to: "/trips/saved",
            replace: true
        })
       });
    })
    it("falls back to root for protocol-relative redirects", async () => {
        const user = userEvent.setup();
        mockMutate.mockImplementation(
            (_variables: undefined, options?: { onSuccess?: () => Promise<void>}) => {
                void options?.onSuccess?.()
            }
        );
        render(<GoogleLoginButton redirect="//evil.example.com" />);
        await user.click(screen.getByRole("button"));
        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith({
                to: "/",
                replace: true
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
        render(<GoogleLoginButton />);
        await user.click(screen.getByRole("button"));
        await waitFor(() => {
         expect(mockNavigate).toHaveBeenCalledWith({
            to: "/",
            replace: true
         });
        });
    })
    it("disables the button when pending", () => {
        setHookState({isPending: true});
        render(<GoogleLoginButton />);
        expect(screen.getByRole("button")).toBeDisabled();
    })
    it("renders mutation errors", () => {
       setHookState({ error: new Error("Popup blocked by browser")});
       render(<GoogleLoginButton />);
       expect(screen.getByRole("alert")).toHaveTextContent(
        "Popup blocked by browser"
       )
    })
})