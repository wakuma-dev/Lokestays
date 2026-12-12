import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import LegalNavbar from "./LegalNavbar";

vi.mock("./ProfileMenu", () => ({
  default: () => <div data-testid="mock-profile-menu" />,
}));

describe("LegalNavbar", () => {
  it("renders a fixed banner header with legal navigation landmark", () => {
    render(<LegalNavbar />);

    const header = screen.getByRole("banner");
    expect(header).toBeInTheDocument();
    expect(header).toHaveClass(
      "fixed",
      "inset-x-0",
      "z-50",
      "backdrop-blur-xl",
      "flex",
      "flex-col",
      "pt-4",
      "md:pt-8",
      "w-full",
      "gap-4",
      "bg-white",
      "text-[#222222]"
    );

    const nav = screen.getByRole("navigation", { name: "Legal navigation" });
    expect(nav).toBeInTheDocument();
    expect(nav).toHaveClass(
      "w-full",
      "max-w-[1400px]",
      "flex",
      "items-start",
      "px-4",
      "md:px-6",
      "lg:px-0",
      "justify-between",
      "mx-auto"
    );
  });

  it("renders the Help Center heading text and ProfileMenu inside the navigation bar", () => {
    render(<LegalNavbar />);

    const nav = screen.getByRole("navigation", { name: "Legal navigation" });
    const title = screen.getByText("Help Center");
    const profileMenu = screen.getByTestId("mock-profile-menu");

    expect(title).toBeInTheDocument();
    expect(title).toHaveClass(
      "font-semibold",
      "text-[17px]",
      "leading-[24px]",
      "capitalize",
      "text-[#222222]"
    );
    expect(nav).toContainElement(title);
    expect(nav).toContainElement(profileMenu);
  });

  it("renders a decorative bottom divider hidden from assistive technologies", () => {
    render(<LegalNavbar />);

    const header = screen.getByRole("banner");
    const divider = header.querySelector('[aria-hidden="true"]');

    expect(divider).not.toBeNull();
    expect(divider).toHaveClass("w-full", "border-b", "border-b-gray-200");
  });
});