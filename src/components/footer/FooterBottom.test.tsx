import { afterEach, vi, describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import FooterBottom from "./FooterBottom";

const EXPECTED_PLATFORMS = ["Facebook", "X", "Instagram"] as const;
describe("FooterBottom", () => {
    afterEach(() => {
        vi.useRealTimers();
    })
    it("should display the current year", () => {
     const pinnedDate = new Date("2026-12-17T12:00:00.000Z");
     vi.useFakeTimers();
     vi.setSystemTime(pinnedDate);
     render(<FooterBottom />);
     const expectedYear = pinnedDate.getUTCFullYear().toString();
     expect(screen.getByText(new RegExp(`\\b${expectedYear}\\b`))).toBeInTheDocument();
    });
    it("should render the social media navigation", () => {
        render(<FooterBottom />);
        expect(screen.getByRole("navigation", { name: "Social media"})).toBeInTheDocument();
    });
    it("should render all social media links with accessible names and safe external attributes", () => {
        render(<FooterBottom />);
        const links = screen.getAllByRole("link", { name: /^Lokestays on /});
        expect(links).toHaveLength(EXPECTED_PLATFORMS.length);

        for(const platform of EXPECTED_PLATFORMS){
            const link = screen.getByRole("link", { name: `Lokestays on ${platform}`});
            expect(link).toBeInTheDocument();
            expect(link).toHaveAttribute("target", "_blank");
            expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
        }
    })
})