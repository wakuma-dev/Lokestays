import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within, act } from "@testing-library/react";
import type { ReactNode } from "react";
import Cookie from "./Cookie";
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
describe("Cookie", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIntersectionCallback = null;
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });
  it("renders main heading, breadcrumb, and last updated date", () => {
    render(<Cookie />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: /learn how lokestays uses cookies/i })).toBeInTheDocument();
    const breadcrumb = screen.getByRole("navigation", { name: /bread crumb/i });
    expect(within(breadcrumb).getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
    const timeEl = screen.getByText("October 13 2026");
    expect(timeEl.tagName).toBe("TIME");
    expect(timeEl).toHaveAttribute("dateTime", "2026-10-13");
  });
  it("renders all 12 cookie sections and matching table of contents links", () => {
    render(<Cookie />);
    const toc = screen.getByRole("complementary", { name: /cookie table of contents/i });
    const tocLinks = within(toc).getAllByRole("link");
    expect(tocLinks).toHaveLength(12);
    expect(tocLinks[0]).toHaveAttribute("href", "#introduction");
    expect(tocLinks[0]).toHaveAttribute("aria-current", "location");
    expect(document.getElementById("introduction")).toBeInTheDocument();
    expect(document.getElementById("contact")).toBeInTheDocument();
    expect(mockObserve).toHaveBeenCalledTimes(12);
  });
  it("updates active table of contents state when IntersectionObserver fires", () => {
    render(<Cookie />);
    const targetSection = document.getElementById("authentication-security") as HTMLElement;
    act(() => {
      mockIntersectionCallback?.(
        [{ isIntersecting: true, target: targetSection } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });
    const toc = screen.getByRole("complementary", { name: /cookie table of contents/i });
    const activeLink = within(toc).getByRole("link", { name: /5\. authentication and security/i });
    expect(activeLink).toHaveAttribute("aria-current", "location");
  });
  it("injects valid JSON-LD structured data and disconnect observer on unmount", () => {
    const { unmount } = render(<Cookie />);
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script).not.toBeNull();
    const parsed = JSON.parse(script?.textContent ?? "{}") as { "@graph": Array<{ "@type": string }> };
    expect(parsed["@graph"].some((node) => node["@type"] === "Webpage")).toBe(true);
    expect(parsed["@graph"].some((node) => node["@type"] === "BreadcrumbList")).toBe(true);
    unmount();
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });
});