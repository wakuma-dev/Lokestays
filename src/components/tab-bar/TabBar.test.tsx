import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import TabBar from "./TabBar";
let mockCurrentPathname = "/";
interface MockLinkProps {
  to: string;
  activeOptions?: { exact?: boolean };
  activeProps?: { className?: string; "aria-current"?: "page" };
  inactiveProps?: { className?: string };
  className?: string;
  children: ReactNode;
}
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    activeOptions,
    activeProps,
    inactiveProps,
    className = "",
    children,
  }: MockLinkProps) => {
    const isActive = activeOptions?.exact
      ? mockCurrentPathname === to
      : mockCurrentPathname === to || mockCurrentPathname.startsWith(`${to}/`);
    const stateProps = isActive ? activeProps : inactiveProps;
    const mergedClassName = [className, stateProps?.className].filter(Boolean).join(" ");
    return (
      <a
        href={to}
        className={mergedClassName}
        aria-current={isActive ? activeProps?.["aria-current"] : undefined}>
        {children}
      </a>
    );
  },
}));
describe("TabBar", () => {
  beforeEach(() => {
    mockCurrentPathname = "/";
  });
  it("renders a semantic navigation landmark with all four ordered tabs", () => {
    render(<TabBar />);
    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    expect(nav).toBeInTheDocument();
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(4);
    const expectedTabs = [
      { name: "Home", href: "/" },
      { name: "Explore", href: "/explore" },
      { name: "Wishlists", href: "/wishlist" },
      { name: "Profile", href: "/profile" },
    ];
    expectedTabs.forEach((tab, index) => {
      expect(links[index]).toHaveAccessibleName(tab.name);
      expect(links[index]).toHaveAttribute("href", tab.href);
    });
  });
  it("marks only Home as active when on the root path", () => {
    mockCurrentPathname = "/";
    render(<TabBar />);
    const homeLink = screen.getByRole("link", { name: "Home" });
    const exploreLink = screen.getByRole("link", { name: "Explore" });
    const wishlistsLink = screen.getByRole("link", { name: "Wishlists" });
    const profileLink = screen.getByRole("link", { name: "Profile" });
    expect(homeLink).toHaveAttribute("aria-current", "page");
    expect(homeLink).toHaveClass("text-[#0f766e]");
    [exploreLink, wishlistsLink, profileLink].forEach((link) => {
      expect(link).not.toHaveAttribute("aria-current");
      expect(link).toHaveClass("text-[#222222]");
    });
  });
  it("keeps Home inactive and marks Explore active on nested explore routes", () => {
    mockCurrentPathname = "/explore/addis-ababa";
    render(<TabBar />);
    const homeLink = screen.getByRole("link", { name: "Home" });
    const exploreLink = screen.getByRole("link", { name: "Explore" });
    expect(homeLink).not.toHaveAttribute("aria-current");
    expect(homeLink).toHaveClass("text-[#222222]");
    expect(exploreLink).toHaveAttribute("aria-current", "page");
    expect(exploreLink).toHaveClass("text-[#0f766e]");
  });
  it("hides decorative icons from assistive technology", () => {
    render(<TabBar />);
    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    const icons = nav.querySelectorAll("svg");
    expect(icons).toHaveLength(4);
    icons.forEach((icon) => {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    });
  });
});