import { beforeEach, afterEach, vi, it, expect } from "vitest";
import Register from "./Register";
import { screen, render, waitFor, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";
import { HelmetProvider } from "react-helmet-async";
import type { ReactNode } from "react";
const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    mutateAsync: vi.fn(),
    toastAdd: vi.fn(),
    isPending: false,
}));
vi.mock("@tanstack/react-router", () => ({
    Link: ({
        to,
        children,
        className
    }: {
        to: string;
        children: ReactNode;
        className?: string
    }) => (
       <a href={to}
          className={className}>
            {children}
          </a>
    ),
    useNavigate: () => mocks.navigate
}));
vi.mock("@/components/ui/toast", () => ({
  useToast: () => ({ add: mocks.toastAdd }),
}));
vi.mock("@/feature/auth", async () => {
    const { z } = await import("zod");
    return {
        registerSchema: z.object({
        fullName: z.string().min(1, "Full name is required"),
        email: z.string().email("Invalid email"),
        password: z.string().min(6, "Password too short"),
        confirmPassword: z.string().min(1, "Confirm password required"),
        initialRole: z.string().optional(),
        agreeTerms: z.boolean().refine((v) => v === true, "Accept terms"),
        })
        .refine((data) => data.password === data.confirmPassword, {
            message: "Passwords must match",
            path: ["confirmPassword"]
        }),
        useSignup: () => ({
            mutateAsync: mocks.mutateAsync,
            get isPending() {
                return mocks.isPending
            }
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
    MyCheckbox: ({
      field,
    }: {
      field: {
        name: string;
        state: { value: boolean };
        handleChange: (v: boolean) => void;
        handleBlur: () => void;
      };
    }) => (
      <label>
        <input
          type="checkbox"
          name={field.name}
          checked={field.state.value}
          onChange={(e) => field.handleChange(e.target.checked)}
          onBlur={field.handleBlur}
        />
        Agree to terms
      </label>
    ),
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
function renderRegister(): ReturnType<typeof render> {
  return render(
    <HelmetProvider>
      <Register />
    </HelmetProvider>
  );
}
describe("Register", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.isPending = false;
        resizeCallback = null;
        vi.stubGlobal("ResizeObserver", ResizeObserverMock);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });
    it("renders initial slide, registration fields, autocomplete hints, and social login", () => {
    renderRegister();
    expect(
      screen.getByRole("heading", { level: 2, name: /find your perfect stay/i })
    ).toBeInTheDocument();
    const fullNameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
    expect(fullNameInput).toHaveAttribute("autocomplete", "name");
    expect(emailInput).toHaveAttribute("type", "email");
    expect(emailInput).toHaveAttribute("autocomplete", "email");
    expect(passwordInput).toHaveAttribute("type", "password");
    expect(passwordInput).toHaveAttribute("autocomplete", "new-password");
    expect(confirmPasswordInput).toHaveAttribute("type", "password");
    expect(confirmPasswordInput).toHaveAttribute("autocomplete", "new-password");
    expect(
      screen.getByRole("button", { name: /continue with google/i })
    ).toBeInTheDocument();
    });
    it("cycles carousel slides forward and wraps backward from index 0", async () => {
    const user = userEvent.setup();
    renderRegister();
    await user.click(screen.getByRole("button", { name: /next slide/i }));
    expect(
      screen.getByRole("heading", { level: 2, name: /feel at home anywhere/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /previous slide/i }));
    expect(
      screen.getByRole("heading", { level: 2, name: /find your perfect stay/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /previous slide/i }));
    expect(
      screen.getByRole("heading", { level: 2, name: /a better way to stay/i })
    ).toBeInTheDocument();
  });
  it("auto-advances after SLIDER_DURATION and pauses on mouse enter", async () => {
    vi.useFakeTimers();
    renderRegister();
    const carousel = screen.getByRole("region", {
      name: /discover places to stay/i,
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(
      screen.getByRole("heading", { level: 2, name: /feel at home anywhere/i })
    ).toBeInTheDocument();
    await act(async () => {
      fireEvent.mouseEnter(carousel);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(12000);
    });
    expect(
      screen.getByRole("heading", { level: 2, name: /feel at home anywhere/i })
    ).toBeInTheDocument();
    await act(async () => {
      fireEvent.mouseLeave(carousel);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(
      screen.getByRole("heading", { level: 2, name: /discover your next destination/i })
    ).toBeInTheDocument();
  });
  it("renders SVG progress border path when ResizeObserver reports dimensions", () => {
    const { container } = renderRegister();
    act(() => {
      resizeCallback?.([{ contentRect: { width: 360, height: 110 } }]);
    });
    const svg = container.querySelector("svg.carousel-progress-track");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("viewBox", "0 0 360 110");
  });
  it("submits valid payload with initialRole='guest', shows toast, and navigates to /login", async () => {
    mocks.mutateAsync.mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    renderRegister();
    await user.type(screen.getByLabelText(/full name/i), "Wakuma Hailu");
    await user.type(screen.getByLabelText(/email address/i), "wakuma@lokestays.com");
    await user.type(screen.getByLabelText(/^password$/i), "Str0ng!Pass");
    await user.type(screen.getByLabelText(/confirm password/i), "Str0ng!Pass");
    await user.click(screen.getByRole("checkbox", { name: /agree to terms/i }));
    await user.click(screen.getByRole("button", { name: /create account/i }));
    await waitFor(() => {
      expect(mocks.mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: "Wakuma Hailu",
          email: "wakuma@lokestays.com",
          password: "Str0ng!Pass",
          confirmPassword: "Str0ng!Pass",
          initialRole: "guest",
          agreeTerms: true,
        })
      );
    });
    expect(mocks.toastAdd).toHaveBeenCalledWith(
    expect.objectContaining({ type: "success" })
    );
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/login", replace: true });
  });
  it.each([
    ["auth/email-already-in-use", "This email is already registered. Please log in."],
    ["auth/invalid-email", "Please enter a valid email address."],
    ["auth/weak-password", "Your password is too weak."],
    ["auth/network-request-failed", "Network error. Please check your connection."],
    ["auth/operation-not-allowed", "Email registration is currently disabled."],
    ["auth/too-many-requests", "Too many attempts. Please try again later."],
    ["auth/internal-error", "Something went wrong. Please try again."],
    ])(
    "maps FirebaseError %s to alert message and error toast",
    async (code, expectedMessage) => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mocks.mutateAsync.mockRejectedValueOnce(new FirebaseError(code, code));
      const user = userEvent.setup();
      renderRegister();
      await user.type(screen.getByLabelText(/full name/i), "Wakuma Hailu");
      await user.type(screen.getByLabelText(/email address/i), "wakuma@lokestays.com");
      await user.type(screen.getByLabelText(/^password$/i), "Str0ng!Pass");
      await user.type(screen.getByLabelText(/confirm password/i), "Str0ng!Pass");
      await user.click(screen.getByRole("checkbox", { name: /agree to terms/i }));
      await user.click(screen.getByRole("button", { name: /create account/i }));
      const alerts = await screen.findAllByRole("alert");
      expect(alerts.some((el) => el.textContent === expectedMessage)).toBe(true);
      expect(mocks.toastAdd).toHaveBeenCalledWith(
        expect.objectContaining({ type: "error", description: expectedMessage })
      );
      errorSpy.mockRestore();
    });
  it("falls back to generic message on non-Firebase errors", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.mutateAsync.mockRejectedValueOnce(new Error("socket hang up"));
    const user = userEvent.setup();
    renderRegister();
    await user.type(screen.getByLabelText(/full name/i), "Wakuma Hailu");
    await user.type(screen.getByLabelText(/email address/i), "wakuma@lokestays.com");
    await user.type(screen.getByLabelText(/^password$/i), "Str0ng!Pass");
    await user.type(screen.getByLabelText(/confirm password/i), "Str0ng!Pass");
    await user.click(screen.getByRole("checkbox", { name: /agree to terms/i }));
    await user.click(screen.getByRole("button", { name: /create account/i }));
    const alerts = await screen.findAllByRole("alert");
    expect(
      alerts.some((el) => el.textContent === "Something went wrong. Please try again.")
    ).toBe(true);
    errorSpy.mockRestore();
  });
  it("disables submit button while signupMutation.isPending is true", () => {
    mocks.isPending = true;
    const { container } = renderRegister();
    expect(
      container.querySelector('button[form="register-form"]')
    ).toBeDisabled();
  })
})