import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import  BecomeHostButton  from "./BecomeHostButton";

describe("BecomeHostButton", () => {
    it("renders an external links with accessible name and visible results", () => {
        render(<BecomeHostButton />);
        const link = screen.getByRole("link", {
            name: "Become a host on Lokestays"
        });
        expect(link).toBeInTheDocument();
        expect(link).toHaveTextContent("Become a host");
        expect(link).toHaveAttribute("href","https://wakuma-dev.github.io/Lokestays-host-dashboard");
    });
    it("enforce secure external tab behavior and expected styling classes", () => {
        render(<BecomeHostButton />);
        const link = screen.getByRole("link", {
            name: "Become a host on Lokestays"
        });
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
        expect(link).toHaveClass(
      "text-[15px]",
      "leading-[20px]",
      "font-medium",
      "tracking-normal",
      "cursor-pointer"
    );
    })
})