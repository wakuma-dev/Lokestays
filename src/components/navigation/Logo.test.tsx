import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { screen, render } from "@testing-library/react";
import Logo from "./Logo";


vi.mock("@tanstack/react-router", () => ({
    Link: ({
        to,
        children,
        className,
        "aria-label": ariaLabel
    }: {
        to: string,
        children: ReactNode,
        className?: string,
        "aria-label"?: string;
    }) => (
        <a href={to}
           className={className}
           aria-label={ariaLabel}>
            {children}
           </a>
    )
}));
vi.mock("../../assets/logo1.png", () => ({
    default: "mocked-logo1.png"
}));

describe("Logo", () => {
    it("render a link to home route with accessible name", () => {
        render(<Logo />);

        const link = screen.getByRole("link", { name: "Lokestays home" });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute("href", "/");
        expect(link).toHaveClass("inline-flex", "shrink-0", "items-start", "-ml-3");
    });

    it("renders the logo image inside a picture element with expected attributes", () => {
        render(<Logo />);

        const img = screen.getByRole("img", { name: "lokestays logo" });
        expect(img).toBeInTheDocument();
        expect(img).toHaveAttribute("src", "mocked-logo1.png");
        expect(img).toHaveAttribute("alt", "lokestays logo");
        expect(img).toHaveClass("w-[160px]", "h-auto", "hidden", "sm:block");
        expect(img.closest("picture")).not.toBeNull();
    });
});