import { describe, vi, it } from "vitest";
import { screen, render } from "@testing-library/react";
import FooterAbout from "./FooterAbout";

vi.mock("@tanstack/react-router", () => ({
    Link: ({ to, children, ...props}: React.ComponentProps<"a"> & { to: string }) => (
        <a href={to} {...props}>
            {children}
        </a>
    )
}));

describe("FooterAbout", () => {
    it("should render the component properly", () => {
        render(<FooterAbout />);
        expect(screen.getByText("Lokestays")).toBeInTheDocument();
    });
    it("should display brand name", () => {
        render(<FooterAbout />);
        expect(screen.getByRole("link", { name: "Lokestays"})).toBeInTheDocument();
    });
    it("should navigate to homepage", () => {
        render(<FooterAbout />);
        expect(screen.getByRole("link", { name: "Lokestays"})).toHaveAttribute(
            "href",
            "/"
        );
    });
    it("should display the company description", () => {
        render(<FooterAbout />);
        expect(screen.getByText(/Ethiopian accommodation platform/i)).toBeInTheDocument()
    })
});
