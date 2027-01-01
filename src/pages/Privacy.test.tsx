import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, act } from "@testing-library/react";
import type { ReactNode } from "react";
import Privacy from "./Privacy";
let mockIntersectionCallback: IntersectionObserverCallback | null = null;
const mockObserve = vi.fn();
const mockDisconnect = vi.fn();
vi.mock("react-helmet-async", () => ({
  Helmet: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} {...props}>{children}</a>
  ),
}));
vi.mock("@/components/common/ScrollToTopButton", () => ({
  default: () => <button type="button">Scroll to top</button>,
}));
class MockIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    mockIntersectionCallback = callback;
  }
  observe = mockObserve;
  disconnect = mockDisconnect;
  unobserve = vi.fn();
}
describe("Privacy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIntersectionCallback = null;
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it("renders main heading, breadcrumb, and last updated date", () => {
    render(<Privacy />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: /your privacy matters to us/i })).toBeInTheDocument();
    const breadcrumb = screen.getByRole("navigation", { name: /breadcrumb/i });
    expect(within(breadcrumb).getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
    const timeEl = screen.getByText("October 11, 2026");
    expect(timeEl.tagName).toBe("TIME");
    expect(timeEl).toHaveAttribute("dateTime", "2026-10-11");
  });
  it("renders all 16 privacy sections and matching table of contents links", () => {
    render(<Privacy />);
    const toc = screen.getByRole("complementary", { name: /privacy policy table of contents/i });
    const tocLinks = within(toc).getAllByRole("link");
    expect(tocLinks).toHaveLength(16);
    expect(tocLinks[0]).toHaveAttribute("href", "#introduction");
    expect(tocLinks[0]).toHaveAttribute("aria-current", "location");
    expect(document.getElementById("introduction")).toBeInTheDocument();
    expect(document.getElementById("contact")).toBeInTheDocument();
    expect(mockObserve).toHaveBeenCalledTimes(16);
  });
  it("updates active table of contents state when IntersectionObserver fires", () => {
    render(<Privacy />);
    const targetSection = document.getElementById("security") as HTMLElement;
    act(() => {
      mockIntersectionCallback?.(
        [{ isIntersecting: true, target: targetSection } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });
    const toc = screen.getByRole("complementary", { name: /privacy policy table of contents/i });
    const activeLink = within(toc).getByRole("link", { name: /10\. data security/i });
    expect(activeLink).toHaveAttribute("aria-current", "location");
  });
  it("injects valid JSON-LD structured data and disconnects observer on unmount", () => {
    const { unmount } = render(<Privacy />);
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script).not.toBeNull();
    const parsed = JSON.parse(script?.textContent ?? "{}") as { "@graph": Array<{ "@type": string }> };
    expect(parsed["@graph"].some((node) => node["@type"] === "WebPage")).toBe(true);
    expect(parsed["@graph"].some((node) => node["@type"] === "BreadcrumbList")).toBe(true);
    unmount();
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });
});