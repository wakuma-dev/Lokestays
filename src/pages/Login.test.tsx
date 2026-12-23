import type { ReactNode } from "react";
import { beforeEach, vi, it, expect, describe, afterEach } from "vitest";
import Login from "./Login";
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";
import { HelmetProvider } from "react-helmet-async";
const mockNavigate = vi.fn();
const mockMutateAsync = vi.fn();
const mockToastAdd = vi.fn();
let mockRedirectSearch: { redirect?: string } = {};
let mockIsPending = false;
vi.mock("@tanstack/react-router", () => ({
     useNavigate: () => mockNavigate,
     Link: ({
        to,
        children,
        className,
     }: {
        to: string;
        children: ReactNode;
        className?: string;
     }) => (
        <a href={to}
           className={className}>
            {children}
           </a>
     )
}));
vi.mock("@/routes/_auth/login", () => ({
    Route: {
        useSearch: () => mockRedirectSearch
    }
}));
vi.mock("@/components/ui/toast", () => ({
    useToast: () => ({ add: mockToastAdd })
}))
vi.mock("@/feature/auth", async () => {
  const { z } = await import("zod");
  return {
    loginSchema: z.object({
      email: z.string().email("Invalid email"),
      password: z.string().min(1, "Password required"),
    }),
    useLogin: () => ({
      mutateAsync: mockMutateAsync,
      get isPending() {
        return mockIsPending;
      },
    }),
    SocialLoginButton: () => <button type="button">Continue with Google</button>,
    MyInput: ({
      field,
      placeholder,
      type = "text",
      isPasswordField,
      autoComplete,
    }: {
      field: {
        name: string;
        state: { value: string; meta: { errors: Array<{ message?: string } | string> } };
        handleChange: (v: string) => void;
        handleBlur: () => void;
      };
      placeholder?: string;
      type?: string;
      isPasswordField?: boolean;
      autoComplete?: string;
    }) => {
      const firstError = field.state.meta.errors[0];
      const errorMessage =
        typeof firstError === "string" ? firstError : firstError?.message;
      return (
        <div>
          <input
            aria-label={placeholder ?? field.name}
            name={field.name}
            type={isPasswordField ? "password" : type}
            placeholder={placeholder}
            autoComplete={autoComplete}
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
          />
          {errorMessage ? <span role="alert">{errorMessage}</span> : null}
        </div>
      );
    },
  };
});
vi.mock("../assets/image/0ad05ce9939f87dbabaf4cfa418bffcd.jpg", () => ({ default: "/img-1.jpg" }));
vi.mock("../assets/image/8vcd3pqDp1KisfIf62HgmbUxUQ_wyPH3sPBldtbTt2bsJOtN-d0uvdl0rZY8lEXM_KTYWvJpR96Lr2K433B_Ig1H40ItLbWfHfDyNAMoGqsrgPRkc3H-T4mrTYcBx15BBiYbx3FC_ZnFAaWbl09U3guAEW3tRzKNMXvF1QNpwa7I9aLCSVP-vFEa72mVPbAt.jpg", () => ({ default: "/img-2.jpg" }));
vi.mock("../assets/image/f5r5JbkkNjnS1_S9dq9iH9qHlBdF6UfNhA0RiaXh8lekGPTex0DY7bzLZFDvzglO6fu0FqrvtEJ0XVWd3-8kd_Gnhp-HcjpnK0DLcbjseS0ZDoyafJcOJToDCAlg9_NNZ8zmFA4N58cWkDydZ2FujH3spz0gAa9QLXqTmq2r1GTPkFvITmC0OWhMOmVCrg-D.jpg", () => ({ default: "/img-3.jpg" }));
vi.mock("../assets/image/ha-lHmne5MVg3k4_ozGpyuZwWAHPd0yBeckmk2rLYBH0YTTvn6gcsjPOlo4Gw7kKDIBrxCX_hJh3f23sUkY2QwQiD3dACWNJthcP-KhX4B6uesiPQymnx74wDnm8edJFfNWelSbLYmhtCcP-LANm6-h5Tsw72ToP0LtU8VSe5iDcKCQulMwc3V1SgVwivi67.jpg", () => ({ default: "/img-4.jpg" }));
vi.mock("../assets/image/o6CA4S7yhzH8YnoIOIWJmkRo_LhUB9RKSZYvZNFlKCQvmQ6iwVfiJAeLCR1wllGSewMU4HOZog8L3BfdVF_FIp-J08ILeD7OATyO-E-h0pxGKBNQw9ltGtrUtosQfKClxTvikOj74_vVMjDVwCbL4dxFT_vt4t4cCb-I9BBXzqXiq8XoHfntaSj1Gz32v8c3.jpg", () => ({ default: "/img-5.jpg" })); 
vi.mock("../assets/image/yGtI_yUCSumYNBzU1Cgdz541hcX1-7atP0c836mS4-YcDFW5ZZrrjsDKy_a_RhNytSXf6kCrYtngh-8KsMHiVWqX-qKnPcXUL8nAewOZZzjoe2m6HE_3ACbE3vDifQnfp4OuCHDazoPMYhENpnF4Y-j9QYuHV9nEkr4tsyvWV-ZLvSPNZzVHa-jfrmUm8kdC.jpg", () => ({ default: "/img-6.jpg" })); 
type ResizeObserverCallbackEntry = { contentRect: { width: number; height: number } };
let resizeCallback: ((entries: ResizeObserverCallbackEntry[]) => void) | null = null;
class ResizeObserverMock {
  private readonly cb: (entries: ResizeObserverCallbackEntry[]) => void;
  constructor(cb: (entries: ResizeObserverCallbackEntry[]) => void) {
    this.cb = cb;
    resizeCallback = cb;
  }
  observe(): void {
    this.cb([{ contentRect: { width: 400, height: 120 } }]);
  }
  disconnect(): void {}
  unobserve(): void {}
}
function renderLogin(): ReturnType<typeof render>{
    return render(
        <HelmetProvider>
            <Login />
        </HelmetProvider>
    );
}
describe("Login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRedirectSearch = {}
    mockIsPending = false;
    resizeCallback = null;
    mockNavigate.mockResolvedValue(undefined);
    vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  })
it("renders initial slide, form controls, autocomplete hints, and social login", () => {
   renderLogin();
   expect(
      screen.getByRole("heading", { name: /find a place to call home/i })
    ).toBeInTheDocument();
   const emailInput = screen.getByLabelText(/enter your email address/i);
   const passwordInput = screen.getByLabelText(/enter your password/i);
   expect(emailInput).toHaveAttribute("type", "email");
   expect(emailInput).toHaveAttribute("autocomplete", "email");
   expect(passwordInput).toHaveAttribute("type", "password");
   expect(passwordInput).toHaveAttribute("autocomplete", "new-password")
   expect(screen.getByPlaceholderText("Enter your email address")).toBeInTheDocument();
   expect(screen.getByPlaceholderText("Enter your password")).toBeInTheDocument();
   expect(screen.getByRole("button", { name: /continue with google/i })
    ).toBeInTheDocument();
  });
it("cycles carousel slides forward and wraps backward from index 0", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole("button", { name: /next slide/i}));
    expect(screen.getByRole("heading", { name: /comfort in every corner/i})).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /previous slide/i}));
    expect(screen.getByRole("heading", { name: /find a place to call home/i})).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /previous slide/i}));
    expect(screen.getByRole("heading", { name: /find your place with lokestays/i})).toBeInTheDocument();
   });
it("auto-advances after SLIDER_DURATION and pauses on mouse enter", async () => {
    vi.useFakeTimers();
    renderLogin();
    const carousel = screen.getByRole("region", {
        name: /discover places to stay/i
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(
      screen.getByRole("heading", { name: /comfort in every corner/i })
    ).toBeInTheDocument();
    await act(async () => {
      fireEvent.mouseEnter(carousel);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(12000);
    });
    expect(screen.getByRole("heading", { name: /comfort in every corner/i })).toBeInTheDocument();
    await act(async () => {
      fireEvent.mouseLeave(carousel);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(
      screen.getByRole("heading", { name: /your city, your way/i })
    ).toBeInTheDocument();
});
it("renders SVG progress border path when ResizeObserver reports dimensions", () => {
    const { container } = renderLogin();
    act(() => {
        resizeCallback?.([{ contentRect: { width: 320, height: 100 } }]);
    });
    const svg = container.querySelector("svg.carousel-progress-track");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("viewBox", "0 0 320 100")
});
it("submits valid credentials, shows success toast, and navigates to safe redirect", async () => {
    mockRedirectSearch = { redirect: "/bookings/123" };
    mockMutateAsync.mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    renderLogin();
    await user.type(screen.getByLabelText(/enter your email address/i), "guest@lokestays.com");
    await user.type(screen.getByLabelText(/enter your password/i), "S3cr3t!Pass");
    await user.click(screen.getByRole("button", { name: /^log in$/i }));
    await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalledWith({
            email: "guest@lokestays.com",
            password: "S3cr3t!Pass",
        });
    });
    expect(mockToastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ type: "success" })
    );
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/bookings/123",
      replace: true,
    });
});
it("rejects protocol-relative // redirects and falls back to '/'", async () => {
    mockRedirectSearch = { redirect: "//evil.example/phish" };
    mockMutateAsync.mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    renderLogin();
    await user.type(
      screen.getByLabelText(/enter your email address/i),
      "guest@lokestays.com"
    );
    await user.type(
      screen.getByLabelText(/enter your password/i),
      "S3cr3t!Pass"
    );
    await user.click(screen.getByRole("button", { name: /^log in$/i }));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/", replace: true });
    });
  });
it.each([
    ["auth/invalid-credential", "Incorrect email or password."],
    ["auth/user-not-found", "User not found."],
    ["auth/wrong-password", "Wrong password."],
    ["auth/network-request-failed", "Network error. Please check your connection."],
    ["auth/too-many-requests", "Too many attempts. Try again later."],
    ["auth/user-disabled", "This account has been disabled."],
    ["auth/operation-not-allowed", "Email login is currently disabled."],
    ["auth/internal-error", "Something went wrong. Please try again."],
  ])(
    "maps FirebaseError %s to alert message %s",
    async (code, expectedMessage) => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockMutateAsync.mockRejectedValueOnce(new FirebaseError(code, code));
      const user = userEvent.setup();
      renderLogin();
     await user.type(
        screen.getByLabelText(/enter your email address/i),
        "guest@lokestays.com"
      );
      await user.type(
        screen.getByLabelText(/enter your password/i),
        "wrong"
      );
      await user.click(screen.getByRole("button", { name: /^log in$/i }));
      const alerts = await screen.findAllByRole("alert");
      expect(alerts.some((el) => el.textContent === expectedMessage)).toBe(true);
      expect(mockToastAdd).toHaveBeenCalledWith(
        expect.objectContaining({ type: "error" })
      );
      errorSpy.mockRestore();
    }
  );
it("disables submit button while loginMutation.isPending is true", () => {
    mockIsPending = true;
    renderLogin();
    expect(screen.getByRole("button", { name: /log in/i })).toBeDisabled();
  });
})