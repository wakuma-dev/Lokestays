import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, act } from "@/test/utils/render";
import { HelmetProvider } from "react-helmet-async";
import React from "react";
import Terms from "./Terms";
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/common/ScrollToTopButton", () => ({
  default: () => <button data-testid="scroll-to-top">Top</button>,
}));
type ObserverCallback = IntersectionObserverCallback;
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string;
  readonly scrollMargin = "0px";
  readonly thresholds: ReadonlyArray<number>;
  private callback: ObserverCallback;
  public observedElements = new Set<Element>();
  static instances: MockIntersectionObserver[] = [];
  constructor(callback: ObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.rootMargin = options?.rootMargin ?? "";
    this.thresholds = Array.isArray(options?.threshold)
      ? options.threshold
      : [options?.threshold ?? 0];
    MockIntersectionObserver.instances.push(this);
  }
  observe(target: Element): void {
    this.observedElements.add(target);
  }
  unobserve(target: Element): void {
    this.observedElements.delete(target);
  }
  disconnect(): void {
    this.observedElements.clear();
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  trigger(entries: Array<{ target: Element; isIntersecting: boolean }>): void {
    const normalized = entries.map(
      (e) =>
        ({
          target: e.target,
          isIntersecting: e.isIntersecting,
        }) as IntersectionObserverEntry
    );
    this.callback(normalized, this);
  }
}
function renderTerms() {
  return render(
    <HelmetProvider>
      <Terms />
    </HelmetProvider>
  );
}
describe("Terms Page", () => {
  beforeEach(() => {
    MockIntersectionObserver.instances = [];
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  it("renders document landmarks, breadcrumb navigation, and last-updated timestamp", () => {
    renderTerms();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: /these terms explain/i })
    ).toBeInTheDocument();
    const breadcrumb = screen.getByRole("navigation", { name: "Bread crumb" });
    const homeLink = within(breadcrumb).getByRole("link", { name: "Home" });
    expect(homeLink).toHaveAttribute("href", "/");
    const currentCrumb = within(breadcrumb).getByText("Terms of Service");
    expect(currentCrumb).toHaveAttribute("aria-current", "page");
    const timeEl = screen.getByText("October 9 2026");
    expect(timeEl.tagName).toBe("TIME");
    expect(timeEl).toHaveAttribute("dateTime", "2026-10-9");
    expect(screen.getByTestId("scroll-to-top")).toBeInTheDocument();
  });
  it("renders all 19 terms sections with matching TOC anchors and unique IDs", () => {
    renderTerms();
    const tocNav = screen.getByRole("navigation", {
      name: "Terms policy sections",
    });
    const tocLinks = within(tocNav).getAllByRole("link");
    expect(tocLinks).toHaveLength(19);
    const seenIds = new Set<string>();
    for (const link of tocLinks) {
      const href = link.getAttribute("href");
      expect(href).toMatch(/^#[a-z0-9-]+$/);
      const id = href!.slice(1);
      expect(seenIds.has(id)).toBe(false);
      seenIds.add(id);
      const sectionEl = document.getElementById(id);
      expect(sectionEl).not.toBeNull();
      expect(sectionEl?.tagName).toBe("SECTION");
      expect(sectionEl).toHaveAttribute("aria-labelledby", `${id}-heading`);
    }
  });
  it("updates active TOC link via IntersectionObserver and disconnects on unmount", () => {
    const { unmount } = renderTerms();
    expect(MockIntersectionObserver.instances).toHaveLength(1);
    const observer = MockIntersectionObserver.instances[0];
    expect(observer.observedElements.size).toBe(19);
    const tocNav = screen.getByRole("navigation", {
      name: "Terms policy sections",
    });
    const firstLink = within(tocNav).getByRole("link", {
      name: "1. Introduction",
    });
    const targetLink = within(tocNav).getByRole("link", {
      name: "5. Property Listings",
    });
    expect(firstLink).toHaveAttribute("aria-current", "location");
    expect(targetLink).not.toHaveAttribute("aria-current");
    const section5 = document.getElementById("property-listings")!;
    act(() => {
      observer.trigger([{ target: section5, isIntersecting: true }]);
    });
    expect(targetLink).toHaveAttribute("aria-current", "location");
    expect(firstLink).not.toHaveAttribute("aria-current");
    const disconnectSpy = vi.spyOn(observer, "disconnect");
    unmount();
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
    expect(observer.observedElements.size).toBe(0);
  });
  it("degrades gracefully when IntersectionObserver is unavailable (SSR / legacy browsers)", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    expect(() => renderTerms()).not.toThrow();
    const tocNav = screen.getByRole("navigation", {
      name: "Terms policy sections",
    });
    const firstLink = within(tocNav).getByRole("link", {
      name: "1. Introduction",
    });
    expect(firstLink).toHaveAttribute("aria-current", "location");
  });
  it("injects valid Helmet metadata and JSON-LD structured data", async () => {
    renderTerms();
    await vi.waitFor(() => {
      expect(document.title).toBe("Terms of Service - Lokestays Help Center");
    });
    const canonical = document.querySelector('link[rel="canonical"]');
    expect(canonical).toHaveAttribute("href", "/terms");
    const script = document.querySelector(
      'script[type="application/ld+json"]'
    );
    expect(script?.textContent).toBeTruthy();
    const parsed = JSON.parse(script!.textContent!);
    expect(parsed["@context"]).toBe("https://schema.org");
    expect(Array.isArray(parsed["@graph"])).toBe(true);
    expect(parsed["@graph"]).toHaveLength(2);
  });
});